import type { Request, Response } from "express";
import { registerSchema, loginSchema } from "../schemas/authSchema.js";
import { registerUser, loginUser } from "../services/authService.js";

export const register = async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ issues: parsed.error.issues });
    }
    const result = await registerUser(parsed.data);
    return res.status(201).json({
      message: "Registered the User",
      data: result,
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Email already registered" });
    }
    console.error(error);
    return res.status(500).json({ message: "Error occured" });
  }
};
export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ issues: parsed.error.issues });
    }
    const result = await loginUser(parsed.data);
    if (result === null)
      return res.status(401).json({ message: "Invalid Email and Password" });
    else {
      const { user, token } = result;
      res.cookie("auth_token", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 1000,
        path: "/",
      });
      return res.status(200).json({
        message: "Login the User",
        data: { user },
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error occured" });
  }
};
