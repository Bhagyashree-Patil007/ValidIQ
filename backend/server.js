
const fs = require("fs");
const path = require("path");
const express = require("express");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const { configureSecurity } = require("./middleware/securityMiddleware");

const app = express();
app.set("trust proxy", 1);
const uploadsPath = path.join(__dirname, "uploads");

fs.mkdirSync(uploadsPath, { recursive: true });

configureSecurity(app);
app.use(express.json());
app.use(
    "/uploads",
    express.static(uploadsPath, {
        index: false,
        dotfiles: "deny",
        setHeaders(res) {
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Content-Security-Policy", "default-src 'none'");
        },
    })
);

app.get("/", (req, res) => {
    res.send("AI Product Validation Platform API is running!");
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/founder/analytics", analyticsRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();
