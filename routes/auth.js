import express from "express";
import { register, login, getMe } from "../controllers/authController.js";
import authenticate from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validateBody.js";
import { registerSchema, loginSchema } from "../validation/authValidation.js";

const router = express.Router();

router.post("/register", validateBody(registerSchema, "Registration"), register);
router.post("/login", validateBody(loginSchema, "Login"), login);
router.get("/me", authenticate, getMe);

export default router;
