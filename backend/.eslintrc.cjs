module.exports = {
  root: true,
  env: { node: true, es2022: true },
  extends: ["eslint:recommended"],
  ignorePatterns: ["node_modules", "manual_scripts", ".eslintrc.cjs"],
  parserOptions: { ecmaVersion: "latest", sourceType: "module" },
  rules: {
    // Express-ის error handler-ს აუცილებლად სჭირდება 4 არგუმენტი (err, req, res, next),
    // ხოლო ignoreRestSiblings უშვებს { password, ...safe } = user ფორმას.
    "no-unused-vars": ["error", { argsIgnorePattern: "^(next|_)", ignoreRestSiblings: true }],
  },
};
