import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

/* ================= DATABASE ================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("MongoDB Error:", err));

/* ================= SCHEMAS ================= */

// USER
const UserSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
});

const User = mongoose.model("User", UserSchema);

// STUDY PLAN
const PlanSchema = new mongoose.Schema({
  userId: String,
  subject: String,
  hours: String,
  topics: String,
  plan: Array,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Plan = mongoose.model("Plan", PlanSchema);

/* ================= AUTH ================= */

// SIGNUP
app.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ error: "User exists" });

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
    });

    res.json({ message: "User created", userId: user._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LOGIN
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: "Wrong password" });

    const token = jwt.sign(
      { id: user._id, email: user.email },
      "SECRET_KEY",
      { expiresIn: "1d" }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= STUDY PLAN ================= */

app.post("/study-plan", async (req, res) => {
  try {
    const { userId, subject, hours, topics } = req.body;

    const plan = [
      `📚 Study ${subject} for ${hours} hour(s)`,
      `📝 Revise ${topics}`,
      "🧠 Practice quiz questions",
      "✅ Review weak areas",
    ];

    await Plan.create({ userId, subject, hours, topics, plan });

    res.json({ plan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= QUIZ ================= */

app.post("/quiz", (req, res) => {
  const { subject } = req.body;

  res.json({
    questions: [
      `What is ${subject}?`,
      `Explain key concept of ${subject}`,
      `Where is ${subject} used?`,
    ],
  });
});

/* ================= HISTORY ================= */

app.get("/history", async (req, res) => {
  try {
    const data = await Plan.find().sort({ createdAt: -1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= SERVER (DEPLOY READY) ================= */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});