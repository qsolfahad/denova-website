import "./env";
import { getAuth } from "firebase-admin/auth";

/** npm run admin:grant -- you@example.com            gives admin access
 *  npm run admin:grant -- you@example.com --remove   takes it away */
async function main() {
  const [email, flag] = process.argv.slice(2);
  if (!email) throw new Error("Add the email address: npm run admin:grant -- you@example.com");
  const auth = getAuth();
  const user = await auth.getUserByEmail(email);
  const claims = { ...user.customClaims };
  if (flag === "--remove") delete claims.admin;
  else claims.admin = true;
  await auth.setCustomUserClaims(user.uid, claims);
  await auth.revokeRefreshTokens(user.uid);
  console.log(`${email} ${flag === "--remove" ? "no longer has" : "now has"} admin access. Sign out and in again to apply it.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
