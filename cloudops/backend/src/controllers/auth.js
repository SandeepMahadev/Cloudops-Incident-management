import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { HttpError } from "../utils/errors.js";
import { textField } from "../utils/incident.js";

export const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});
function authBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new HttpError(400, "Expected an object");
  return body;
}
const emailValue = (email) => {
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  )
    throw new HttpError(400, "Enter a valid email");
  return email.trim().toLowerCase();
};
export function authController(secret) {
  function session(res, user, status = 200) {
    const token = jwt.sign({}, secret, {
      subject: user.id,
      expiresIn: "8h",
      algorithm: "HS256",
    });
    res.status(status).json({ token, user: publicUser(user) });
  }
  return {
    async register(req, res) {
      const { name, email, password } = authBody(req.body);
      const validName = textField(name, "Name", 2, 80);
      const validEmail = emailValue(email);
      if (
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
      )
        throw new HttpError(
          400,
          "Password must have at least 8 characters and at most 72 UTF-8 bytes",
        );
      const user = await User.create({
        name: validName,
        email: validEmail,
        passwordHash: await bcrypt.hash(password, 12),
        role: "developer",
      });
      session(res, user, 201);
    },
    async login(req, res) {
      const { email, password } = authBody(req.body);
      const validEmail = emailValue(email);
      if (typeof password !== "string" || Buffer.byteLength(password) > 72)
        throw new HttpError(400, "Invalid password");
      const user = await User.findOne({ email: validEmail }).select(
        "+passwordHash",
      );
      if (!user || !(await bcrypt.compare(password, user.passwordHash)))
        throw new HttpError(401, "Invalid email or password");
      session(res, user);
    },
  };
}
