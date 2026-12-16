-- CreateTable
CREATE TABLE "Konto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "anbieter" TEXT NOT NULL,
    "anbieterId" TEXT NOT NULL,
    "email" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Konto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Klasse" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "schule" TEXT NOT NULL DEFAULT 'BBW',
    "klassenlehrperson" TEXT,
    "tage" TEXT NOT NULL DEFAULT '',
    "code" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "KlasseModul" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "klasseId" TEXT NOT NULL,
    "modulId" TEXT NOT NULL,
    "lehrperson" TEXT,
    "zimmer" TEXT,
    CONSTRAINT "KlasseModul_klasseId_fkey" FOREIGN KEY ("klasseId") REFERENCES "Klasse" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "KlasseModul_modulId_fkey" FOREIGN KEY ("modulId") REFERENCES "Modul" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Einladung" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "erstelltVonId" TEXT NOT NULL,
    "eingeloestVon" TEXT,
    "eingeloestAm" DATETIME,
    "ablauf" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Einladung_erstelltVonId_fkey" FOREIGN KEY ("erstelltVonId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'LERNENDE',
    "kuerzel" TEXT,
    "istAdmin" BOOLEAN NOT NULL DEFAULT false,
    "eingerichtet" BOOLEAN NOT NULL DEFAULT false,
    "klasseId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_klasseId_fkey" FOREIGN KEY ("klasseId") REFERENCES "Klasse" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_User" ("createdAt", "email", "id", "name", "passwordHash", "role") SELECT "createdAt", "email", "id", "name", "passwordHash", "role" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
-- Bestehende Benutzer gelten als eingerichtet; die Seed-Lehrperson wird Admin
UPDATE "User" SET "eingerichtet" = 1;
UPDATE "User" SET "istAdmin" = 1 WHERE "email" = 'lehrperson@lernschwarm.local';
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Konto_anbieter_anbieterId_key" ON "Konto"("anbieter", "anbieterId");

-- CreateIndex
CREATE UNIQUE INDEX "Klasse_name_key" ON "Klasse"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Klasse_code_key" ON "Klasse"("code");

-- CreateIndex
CREATE UNIQUE INDEX "KlasseModul_klasseId_modulId_key" ON "KlasseModul"("klasseId", "modulId");

-- CreateIndex
CREATE UNIQUE INDEX "Einladung_code_key" ON "Einladung"("code");
