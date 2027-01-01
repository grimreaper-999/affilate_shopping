-- The User table was not used before sign-in was added, so it has no rows to fill
DROP INDEX "User_email_key";
ALTER TABLE "User" ADD COLUMN "firebaseUid" TEXT NOT NULL,
ALTER COLUMN "email" DROP NOT NULL;
CREATE UNIQUE INDEX "User_firebaseUid_key" ON "User"("firebaseUid");
