<<<<<<< HEAD
import tseslint from "typescript-eslint";

const eslintConfig = tseslint.config(
  ...tseslint.configs.recommended,
  { ignores: [".next/**", "node_modules/**"] }
);

export default eslintConfig;
=======
import tseslint from "typescript-eslint";

const eslintConfig = tseslint.config(
  ...tseslint.configs.recommended,
  { ignores: [".next/**", "node_modules/**"] }
);

export default eslintConfig;
>>>>>>> b921e59 (Sync NextGenPay updates for Vercel deployment)
