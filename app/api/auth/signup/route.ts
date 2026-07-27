// app/api/auth/signup/route.ts
//
// This is the API route that creates a new user account.
// The signup page will POST to /api/auth/signup with { name, email, password }.
// We hash the password with bcrypt before saving — NEVER store plain-text passwords.

import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    // Parse the JSON body sent by the signup form
    const body = await req.json()
    const { name, email, password } = body

    // --- Basic validation ---
    // Always validate on the server, even if the frontend also validates.
    // Anyone can send a raw HTTP request to your API and skip your UI.
    if (!name || !email || !password) {
      return Response.json(
        { error: 'Name, email, and password are all required.' },
        { status: 400 } // 400 = Bad Request
      )
    }

    if (password.length < 6) {
      return Response.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      )
    }

    // --- Check if email is already taken ---
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return Response.json(
        { error: 'An account with that email already exists.' },
        { status: 409 } // 409 = Conflict
      )
    }

    // --- Hash the password ---
    // bcrypt.hash() takes the plain password and a "salt rounds" number.
    // Salt rounds = how many times the hashing algorithm runs.
    // 12 is a good default: strong enough to be secure, fast enough to not annoy users.
    // The higher the number, the slower (and harder for attackers to brute-force).
    const hashedPassword = await bcrypt.hash(password, 12)

    // --- Create the user in the database ---
    // We store the hashed password, never the plain one.
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    })

    // Return success — but don't send the password hash back to the client
    return Response.json(
      {
        message: 'Account created successfully.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      },
      { status: 201 } // 201 = Created
    )
  } catch (error) {
    // Log the real error on the server for debugging
    console.error('[signup] Error creating user:', error)

    // Send a generic message to the client (don't leak internal details)
    return Response.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
