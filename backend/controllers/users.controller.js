import { pool } from "../server.js";
import { toPublicUser } from "../middleware/auth.middleware.js";
import { parseId } from "../utils/parseId.js";

// აბრუნებს ყველა მომხმარებელს id-ის ზრდადობით.
// ჯერ კითხულობს ბაზიდან სრულ ჩანაწერებს, შემდეგ თითოეულს ატარებს toPublicUser-ზე,
// რათა მგრძნობიარე ველები (მაგ. password) პასუხში არ მოხვდეს.
export const getUsers = async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM users ORDER BY id ASC");
    return res.status(200).json(result.rows.map(toPublicUser));
  } catch (err) {
    return next(err);
  }
};

// ცვლის კონკრეტული მომხმარებლის ადმინისტრაციულ უფლებებს.
// endpoint იღებს user id-ს params-დან და body-დან is_active და/ან role-ს.
// update კეთდება დინამიურად მხოლოდ იმ ველებზე, რომლებიც რეალურად გადმოიცა,
// self-modification იბლოკება, ბოლოს ბრუნდება განახლებული მომხმარებლის safe ვერსია.
export const updateUserPermissions = async (req, res, next) => {
  try {
    // ვამოწმებთ, რომ id იყოს ვალიდური დადებითი მთელი რიცხვი PostgreSQL INTEGER-ის ფარგლებში.
    const userId = parseId(req.params.id);
    if (!userId) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    // ადმინს საკუთარ თავზე უფლების შეცვლა არ შეუძლია.
    if (req.user?.id === userId) {
      return res.status(403).json({ message: "Cannot modify own permissions" });
    }

    const { is_active, role, is_private_contributor } = req.body || {};
    // მოთხოვნა უნდა შეიცავდეს მინიმუმ ერთ მართვად ველს.
    if (is_active === undefined && role === undefined && is_private_contributor === undefined) {
      return res.status(400).json({ message: "Provide is_active, role, or is_private_contributor" });
    }
    // გადმოცემული ბულეან ველების ტიპი ცხადად მოწმდება, რომ არასწორი მნიშვნელობა ჩუმად არ იგნორირდეს.
    if (is_active !== undefined && typeof is_active !== "boolean") {
      return res.status(400).json({ message: "is_active must be boolean" });
    }
    if (is_private_contributor !== undefined && typeof is_private_contributor !== "boolean") {
      return res.status(400).json({ message: "is_private_contributor must be boolean" });
    }
    // role მხოლოდ დაშვებულ მნიშვნელობებს უნდა შეიცავდეს.
    const ALLOWED_ROLES = ["user", "editor", "admin"];
    if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role. Allowed: user, editor, admin" });
    }

    const fields = [];
    const values = [];

    if (typeof is_active === "boolean") {
      values.push(is_active);
      fields.push(`is_active = $${values.length}`);
    }
    if (role !== undefined) {
      values.push(role);
      fields.push(`role = $${values.length}`);
    }
    if (typeof is_private_contributor === "boolean") {
      values.push(is_private_contributor);
      fields.push(`is_private_contributor = $${values.length}`);
    }
    // უფლებების ცვლილებასთან ერთად ვინახავთ update დროსაც.
    fields.push("updated_at = CURRENT_TIMESTAMP");
    values.push(userId);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json(toPublicUser(result.rows[0]));
  } catch (err) {
    return next(err);
  }
};
