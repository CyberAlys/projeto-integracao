export function soAdmin(req, res, next)
{
    if (!req.session?.user)
    {
        return res.status(401).send({ erro: "Precisas de fazer login" })
    }
    if (req.session.user.role !== "adm")
    {
        return res.status(403).send({ erro: "Só administradores" })
    }
    next()
}
