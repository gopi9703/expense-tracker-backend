import jwt from "jsonwebtoken";

const authenticateJwt = (req, res, next) => {

    const cleanPath = req.path.replace(/\/$/, "");
    const publicPaths = ["/login", "/register"];
    if (publicPaths.includes(cleanPath)) {
        return next();
    }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).send("Authorization header missing");
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).send("Token missing");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    console.log("Decoded JWT:", decoded);
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).send({
        success: false,
        message: "Token expired"
      });
    }
    if(error.name === "JsonWebTokenError"){
      return res.status(401).send({
        success: false,
          message: "Invalid authentication token"
      });
    }
    return res.status(500).send({
      success: false,
      message: "Authentication failed due to an unexpected error"
    });
  }
};

export default authenticateJwt;