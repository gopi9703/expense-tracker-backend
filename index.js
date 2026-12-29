import express from "express";
import authenticationRouter from "./routes/authentication.route.js";
import expensesRouter from "./routes/expenses.route.js";
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { validTransactionMethods } from "./Util/index.js";
import helmet from "helmet";
import cors from "cors";

const app = express();
app.use(express.json(),helmet(), cors({
  origin: process.env.CLIENT_URL,
   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
   credentials: true
}));

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Expense Tracker API is healthy'
  });
});

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Expense Tracker API",
      version: "1.0.0",
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        ExpenseInput: {
          type: "object",
          properties: {
            amount: { type: "number", example: 250.5 },
            description: { type: "string", example: "Lunch" },
            category: { type: "string", example: "Food" },
            transactionType: { type: "string", enum: ["INCOME", "EXPENSE"] },
            transactionMethod: { type: "string", enum: validTransactionMethods },
          },
        },
      },
    },
  },
  apis: ["./routes/*.js"],
});

app.use("/auth", authenticationRouter);
// Must come before "/", whose router requires a JWT for every request reaching it
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  swaggerOptions: {
    persistAuthorization: true,
  },
}));
app.use("/", expensesRouter);

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});

