import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as userModel from "../models/userModel.js";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

function invalidCredentials(res) {
  return res.status(401).json({
    error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
  });
}

export async function register(req, res) {
  const { email, password } = req.body;

  const existing = await userModel.findByEmail(email);
  if (existing) {
    return res.status(409).json({
      error: { code: "EMAIL_TAKEN", message: "A user with this email already exists" },
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await userModel.create({ email, passwordHash });

  res.status(201).json({
    id: user.id,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await userModel.findByEmail(email);
  if (!user) return invalidCredentials(res);

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) return invalidCredentials(res);

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  res.status(200).json({ token });
}

export async function getMe(req, res) {
  const user = await userModel.findById(req.user.id);
  if (!user) {
    return res.status(404).json({
      error: { code: "USER_NOT_FOUND", message: "User not found" },
    });
  }

  res.status(200).json({
    id: user.id,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  });
}
