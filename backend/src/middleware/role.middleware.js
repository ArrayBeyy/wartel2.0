export const requireRole = (allowedRoleIds = []) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoleIds.includes(req.user.role_id)) {
      return res.status(403).json({
        message: "Anda tidak memiliki akses ke resource ini",
      })
    }
    next()
  }
}
