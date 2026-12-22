import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import express from "express"
import session from "express-session"
import MySQLStoreFactory from "express-mysql-session"
import { OAuth2Client } from "google-auth-library"

const MySQLStore = MySQLStoreFactory(session)
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000

export function isGoogleAuthConfigured(env = process.env) {
    return Boolean(
        env.GOOGLE_CLIENT_ID &&
        env.GOOGLE_CLIENT_SECRET &&
        env.GOOGLE_CALLBACK_URL &&
        env.SESSION_SECRET && env.SESSION_SECRET.length >= 32
    )
}

export function createGoogleUserRepository(pool) {
    return async ({ googleId, email, name }) => {
        const database = pool.promise()
        await database.execute(
            "INSERT INTO `user` (id_google, email, name, role) VALUES (?, ?, ?, 'user') " +
            "ON DUPLICATE KEY UPDATE email = ?, name = ?",
            [googleId, email, name, email, name]
        )
        const [users] = await database.execute(
            "SELECT id_user, email, name, role FROM `user` WHERE id_google = ? LIMIT 1",
            [googleId]
        )
        return users[0] ?? null
    }
}

function saveSession(req) {
    return new Promise((resolve, reject) => {
        req.session.save(error => error ? reject(error) : resolve())
    })
}

function regenerateSession(req) {
    return new Promise((resolve, reject) => {
        req.session.regenerate(error => error ? reject(error) : resolve())
    })
}

function destroySession(req) {
    return new Promise((resolve, reject) => {
        req.session.destroy(error => error ? reject(error) : resolve())
    })
}

function secureStringEqual(left, right) {
    if (typeof left !== "string" || typeof right !== "string") return false
    const leftBuffer = Buffer.from(left)
    const rightBuffer = Buffer.from(right)
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer)
}

export function createSessionMiddleware({ pool, env = process.env, sessionStore }) {
    if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return null
    const store = sessionStore ?? new MySQLStore({
        clearExpired: true,
        createDatabaseTable: false,
        endConnectionOnClose: false
    }, pool)
    return session({
        name: "discoteca.sid",
        secret: env.SESSION_SECRET,
        store,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: SESSION_MAX_AGE
        }
    })
}

function unavailableRouter() {
    const router = express.Router()
    const unavailable = (req, res) => res.status(503).json({ error: "google_auth_not_configured" })
    router.get("/google", unavailable)
    router.get("/google/callback", unavailable)
    router.get("/me", unavailable)
    router.post("/logout", unavailable)
    return router
}

export function createGoogleAuthRouter({
    pool,
    env = process.env,
    sessionStore,
    sessionMiddleware,
    oauthClient,
    userRepository
}) {
    if (!isGoogleAuthConfigured(env)) return unavailableRouter()

    const router = express.Router()
    const clientId = env.GOOGLE_CLIENT_ID
    const callbackUrl = env.GOOGLE_CALLBACK_URL
    const client = oauthClient ?? new OAuth2Client(clientId, env.GOOGLE_CLIENT_SECRET, callbackUrl)
    const findOrCreateGoogleUser = userRepository ?? createGoogleUserRepository(pool)

    if (!sessionMiddleware) {
        router.use(createSessionMiddleware({ pool, env, sessionStore }))
    }

    router.get("/google", async (req, res) => {
        const state = randomBytes(32).toString("base64url")
        const verifier = randomBytes(32).toString("base64url")
        const challenge = createHash("sha256").update(verifier).digest("base64url")

        req.session.oauthState = state
        req.session.codeVerifier = verifier

        try {
            const authorizationUrl = client.generateAuthUrl({
                access_type: "online",
                scope: ["openid", "email", "profile"],
                state,
                code_challenge: challenge,
                code_challenge_method: "S256",
                prompt: "select_account"
            })
            await saveSession(req)
            res.redirect(authorizationUrl)
        } catch {
            res.status(503).json({ error: "google_auth_unavailable" })
        }
    })

    router.get("/google/callback", async (req, res) => {
        if (!secureStringEqual(req.query.state, req.session.oauthState) || !req.session.codeVerifier) {
            return res.status(400).json({ error: "invalid_oauth_state" })
        }

        const verifier = req.session.codeVerifier
        delete req.session.oauthState
        delete req.session.codeVerifier

        try {
            await saveSession(req)
        } catch {
            return res.status(503).json({ error: "session_unavailable" })
        }

        if (req.query.error) return res.redirect("/?auth=cancelled")
        if (typeof req.query.code !== "string") {
            return res.status(400).json({ error: "missing_authorization_code" })
        }

        try {
            const { tokens } = await client.getToken({
                code: req.query.code,
                codeVerifier: verifier,
                redirect_uri: callbackUrl
            })
            if (!tokens.id_token) return res.status(401).json({ error: "invalid_google_token" })

            const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId })
            const profile = ticket.getPayload()
            if (!profile?.sub || !profile.email || profile.email_verified !== true) {
                return res.status(403).json({ error: "unverified_google_account" })
            }

            const user = await findOrCreateGoogleUser({
                googleId: profile.sub,
                email: profile.email,
                name: profile.name || profile.email
            })
            if (!user) return res.status(500).json({ error: "user_persistence_failed" })

            await regenerateSession(req)
            req.session.user = {
                id_user: user.id_user,
                email: user.email,
                name: user.name,
                role: user.role
            }
            await saveSession(req)
            return res.redirect("/")
        } catch {
            return res.status(401).json({ error: "google_login_failed" })
        }
    })

    router.get("/me", (req, res) => {
        if (!req.session.user) return res.status(401).json({ error: "not_authenticated" })
        res.json({ user: req.session.user })
    })

    router.post("/logout", async (req, res) => {
        try {
            if (req.session) await destroySession(req)
            res.clearCookie("discoteca.sid", {
                httpOnly: true,
                secure: env.NODE_ENV === "production",
                sameSite: "lax"
            })
            res.status(204).end()
        } catch {
            res.status(503).json({ error: "logout_failed" })
        }
    })

    return router
}