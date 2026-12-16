-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'LERNENDE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Modul" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "titel" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Skript" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "modulId" TEXT NOT NULL,
    "dateiname" TEXT NOT NULL,
    "pdfPfad" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Skript_modulId_fkey" FOREIGN KEY ("modulId") REFERENCES "Modul" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SkriptSeite" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "skriptId" TEXT NOT NULL,
    "seite" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    CONSTRAINT "SkriptSeite_skriptId_fkey" FOREIGN KEY ("skriptId") REFERENCES "Skript" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notiz" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "modulId" TEXT NOT NULL,
    "fotoPfad" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEU',
    "laeuft" TEXT,
    "fehlerText" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Notiz_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notiz_modulId_fkey" FOREIGN KEY ("modulId") REFERENCES "Modul" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Satz" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "notizId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "textErkannt" TEXT NOT NULL,
    "textAktuell" TEXT NOT NULL,
    CONSTRAINT "Satz_notizId_fkey" FOREIGN KEY ("notizId") REFERENCES "Notiz" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Abgleich" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "notizId" TEXT NOT NULL,
    "skriptId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rohJson" TEXT NOT NULL,
    CONSTRAINT "Abgleich_notizId_fkey" FOREIGN KEY ("notizId") REFERENCES "Notiz" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Eintrag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "abgleichId" TEXT NOT NULL,
    "satzId" TEXT,
    "typ" TEXT NOT NULL,
    "titel" TEXT NOT NULL,
    "erklaerung" TEXT NOT NULL,
    "skriptSeite" INTEGER,
    "skriptZitat" TEXT,
    CONSTRAINT "Eintrag_abgleichId_fkey" FOREIGN KEY ("abgleichId") REFERENCES "Abgleich" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Eintrag_satzId_fkey" FOREIGN KEY ("satzId") REFERENCES "Satz" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Modul_code_key" ON "Modul"("code");

-- CreateIndex
CREATE INDEX "SkriptSeite_skriptId_seite_idx" ON "SkriptSeite"("skriptId", "seite");
