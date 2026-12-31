import app from "./app.js";
import { connectDB } from "./config/db.js";

const port = process.env.PORT || 4000;

try {
  await connectDB();
  app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
} catch (err) {
  console.error("Could not start:", err.message);
  process.exit(1);
}
