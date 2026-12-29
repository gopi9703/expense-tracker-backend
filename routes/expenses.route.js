import express from "express";
import { expenseTable } from "../src/db/schema.js";
import expensesDatabase from "../src/index.js";
import { and, eq } from "drizzle-orm";
import authenticateJwt from "../middleware/authentication.middlewear.js";
import { validTransactionMethods } from "../Util/index.js";

const router = express.Router();

router.use(authenticateJwt);

/**
 * @swagger
 * tags:
 *   name: Expenses
 *   description: Expense management
 */

/**
 * @swagger
 * /getAllExpenses:
 *   get:
 *     summary: Get all expenses of the logged-in user
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of expenses
 *       401:
 *         description: Missing, invalid or expired token
 *       500:
 *         description: Failed to fetch expenses
 */
router.get("/getAllExpenses", async (req, res) => {
  try {
    const expenses = await expensesDatabase.select().from(expenseTable).where(eq(expenseTable.userId, req.user.id));
    return res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    console.error("Failed to fetch expenses:", error);
    return res.status(500).send({ success: false, message: "Failed to fetch expenses" });
  }
});

/**
 * @swagger
 * /addExpense:
 *   post:
 *     summary: Add an expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/ExpenseInput'
 *               - required: [amount, description, category, transactionType, transactionMethod]
 *     responses:
 *       201:
 *         description: Expense created
 *       400:
 *         description: Missing fields, invalid amount or invalid transaction method
 *       401:
 *         description: Missing, invalid or expired token
 *       500:
 *         description: Failed to add expense
 */
router.post("/addExpense", async(req, res) => {
  const { amount, description, category, transactionType, transactionMethod } = req.body;
  if (!amount || !description || !category || !transactionType || !transactionMethod) {
    return res.status(400).send({ success: false, message: "All fields are required" });
  }


    if(!validTransactionMethods.includes(transactionMethod.toUpperCase())){
      return res.status(400).send({ success: false, message: "Invalid transaction method" });
    }
  

  if (isNaN(amount) || amount <= 0) {
    return res.status(400).send({ success: false, message: "Invalid amount" });
  }

  try {
    const [newExpense] = await expensesDatabase.insert(expenseTable).values({
      userId: req.user.id,
      amount,
      description,
      category,
      transactionType,
      transactionMethod
    }).returning({
      id: expenseTable.id,
      userId: expenseTable.userId,
      amount: expenseTable.amount,
      description: expenseTable.description,
      category: expenseTable.category,
      transactionType: expenseTable.transactionType,
      transactionMethod: expenseTable.transactionMethod
    });

    return res.status(201).json({ success: true, data: newExpense });
  } catch (error) {
    return res.status(500).send({ success: false, message: "Failed to add expense" });
  }
});

/**
 * @swagger
 * /getExpenseById/{id}:
 *   get:
 *     summary: Get one expense by ID
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: The expense
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Failed to fetch expense
 */
router.get("/getExpenseById/:id", async (req, res) => {
  const { id } = req.params;
  console.log("Fetching expense with ID:", id);
  if (!id) {
    return res.status(400).send({ success: false, message: "Expense ID is required" });
  }

  try {
    const [expense] = await expensesDatabase.select().from(expenseTable)
      .where(and(eq(expenseTable.id, id), eq(expenseTable.userId, req.user.id)));
    
    if (!expense) {
      return res.status(404).send({ success: false, message: "Expense not found" });
    }
    return res.status(200).json({ success: true, data: expense });
  } catch (error) {
    console.error("Failed to fetch expense:", error);
    return res.status(500).send({ success: false, message: "Failed to fetch expense" });
  }
});

/**
 * @swagger
 * /updateExpense/{id}:
 *   patch:
 *     summary: Update an expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ExpenseInput'
 *     responses:
 *       200:
 *         description: Expense updated
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Failed to update expense
 */
router.patch("/updateExpense/:id", async(req, res) => {
  const { id } = req.params;
  const { amount, description, category, transactionType, transactionMethod } = req.body;
  if (!id) {
    return res.status(400).send({ success: false, message: "Expense ID is required" });
  }

  try {
    const updated = await expensesDatabase.update(expenseTable).set({
      amount,
      description,
      category,
      transactionType,
      transactionMethod
    }).where(and(eq(expenseTable.id, id), eq(expenseTable.userId, req.user.id)));

    if (updated.rowCount === 0) {
      return res.status(404).send({ success: false, message: "Expense not found" });
    }
    return res.status(200).json({ success: true, message: "Expense updated successfully" });
  } catch (error) {
    return res.status(500).send({ success: false, message: "Failed to update expense" });
  }
});

/**
 * @swagger
 * /deleteExpense/{id}:
 *   delete:
 *     summary: Delete an expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Expense deleted
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Failed to delete expense
 */
router.delete("/deleteExpense/:id", async (req, res) => {
  const { id } = req.params;
  if (!id) {
    return res.status(400).send({ success: false, message: "Expense ID is required" });
  }
  try {
    const deleted = await expensesDatabase.delete(expenseTable)
      .where(and(eq(expenseTable.id, id), eq(expenseTable.userId, req.user.id)));

    if (deleted.rowCount === 0) {
      return res.status(404).send({ success: false, message: "Expense not found" });
    }
    return res.status(200).json({ success: true, message: "Expense deleted successfully" });
  } catch (error) {
    console.error("Failed to delete expense:", error);
    return res.status(500).send({ success: false, message: "Failed to delete expense" });
  }
});

export default router;