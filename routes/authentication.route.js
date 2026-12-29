import express from "express";
import { randomBytes, createHmac } from "crypto";
import { userTable, expenseTable } from "../src/db/schema.js";
import  expensesDatabase  from "../src/index.js";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Authentication
 *     description: User registration and login
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, age, password]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: John
 *               lastName:
 *                 type: string
 *                 example: Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               age:
 *                 type: integer
 *                 example: 25
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Secret@123
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Missing fields or user already exists
 *       500:
 *         description: Error registering user
 */

router.post("/register", async (req, res) => {
  const {firstName, lastName, email, age, password} = req.body;

  if(!firstName || !lastName || !email || !age || !password) {
    return res.status(400).send("All fields are required");
  }

  const isUserExist = await expensesDatabase.select().from(userTable).where((table) => eq(table.email, email));
  if (isUserExist.length > 0) {
    return res.status(400).send("User already exists");
  }

  const salt = randomBytes(256).toString("hex");
  const hashedPassword = createHmac("sha256", salt).update(password).digest("hex");

  // Save the user to the database
  try {
    const [newUser] = await expensesDatabase.insert(userTable).values({
      firstName,
      lastName,
      email,
      age,
      password: hashedPassword,
      salt,
    }).returning({
      id: userTable.id, firstName: userTable.firstName, lastName: userTable.lastName, email: userTable.email, age: userTable.age  
    });

     res.status(201).json({ message: "User created successfully!", data: {
      id: newUser.id, firstName: newUser.firstName, lastName: newUser.lastName, email: newUser.email, age: newUser.age  
    }
    });
  } catch (error) {
    return res.status(500).send("Error registering user");
  } 

});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log in and receive a JWT
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Secret@123
 *     responses:
 *       200:
 *         description: Login successful, the token is in the data field
 *       400:
 *         description: Missing fields or invalid email or password
 *       500:
 *         description: Error logging in
 */

router.post("/login", async (req, res) => {
    const {email, password} = req.body;
    
  // Login logic here
  if(!email || !password) {
    return res.status(400).send("Email and password are required");
  }

  const [user] = await expensesDatabase.select(
    { 
      salt: userTable.salt,
      password: userTable.password,
      lastName: userTable.lastName,
      id: userTable.id, 
      firstName: userTable.firstName, 
      lastName: userTable.lastName, 
      email: userTable.email, 
      age: userTable.age 
     }
  ).from(userTable).where((table) => eq(table.email, email));
  if(!user) {
    return res.status(400).send({
      success: false,
      message: "Invalid email or password"
    });
  }

  const { salt, password: storedHashedPassword } = user;
  const hashedPassword = createHmac("sha256", salt).update(password).digest("hex");
  if(hashedPassword !== storedHashedPassword) {
    return res.status(400).send({
      success: false,
      message: "Invalid email or password"
    });
  }

  const userPayloadToJwt = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    age: user.age
  };

  const generatedJwtToken = jwt.sign(userPayloadToJwt, process.env.JWT_SECRET, { expiresIn: '1h' });

  return res.status(200).json({ message: "User logged in", data: generatedJwtToken });
});

export default router;  