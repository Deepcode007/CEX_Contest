import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { prisma } from "../db.js";
import { authSchema } from "../types/auth-schema.js";
import { createToken } from "../utils/auth.js";
import { sendValidationError } from "../utils/validation.js";

export async function signup(req: Request, res: Response): Promise<void> {
  const parsedBody = authSchema.safeParse(req.body);
  if (!parsedBody.success) {
    sendValidationError(res, parsedBody.error);
    return;
  }

  const { username, password } = parsedBody.data;
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
      },
    });

    res.status(201).json({
      token: createToken({ userId: user.id }),
      userId: user.id,
      username: user.username,
    });
  } catch {
    res.status(409).json({ error: "username already exists" });
  }
}

export async function signin(req: Request, res: Response): Promise<void> {
	try {
		const result = authSchema.safeParse(req.body);
		if (!result.success) {
			res.status(400).json({
				success: false,
				error: "Invalid inputs"
            });
            return;
		}
  
        let user = await prisma.user.findUnique({
            where: {
                username: result.data.username
            }
		})
  
		if (!user) {
			res.status(400).json({
				success: false,
				error: "User not found"
            })
            return;
		}
  
		if (!await bcrypt.compare(result.data.password, user.password)) {
			res.status(401).json({
				success: false,
				error: "Invalid Password"
            })
			return
		}
  
		res.status(201).json({
			success: true,
			data: createToken({userId: user.id})
        })
        return;
  
	}
	catch (e) {
		res.status(500).json({
			success: false,
			error: "Internal Server error"
        })
		return
	}
}
