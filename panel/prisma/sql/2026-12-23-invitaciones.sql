-- Tabla de invitaciones (links de alta para equipo y pacientes).
-- Correr una vez en el SQL Editor de Supabase.

-- CreateEnum
CREATE TYPE "TipoInvitacion" AS ENUM ('EQUIPO', 'PACIENTE');

-- CreateTable
CREATE TABLE "invitaciones" (
    "id" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "tipo" "TipoInvitacion" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "rol" "RolUsuario",
    "pacienteId" TEXT,
    "email" TEXT,
    "creadoPorId" TEXT NOT NULL,
    "expiraEn" TIMESTAMP(3) NOT NULL,
    "usadaEn" TIMESTAMP(3),
    "revocada" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitaciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invitaciones_tokenHash_key" ON "invitaciones"("tokenHash");

-- CreateIndex
CREATE INDEX "invitaciones_centroId_tipo_idx" ON "invitaciones"("centroId", "tipo");

-- AddForeignKey
ALTER TABLE "invitaciones" ADD CONSTRAINT "invitaciones_centroId_fkey" FOREIGN KEY ("centroId") REFERENCES "centros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitaciones" ADD CONSTRAINT "invitaciones_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "pacientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitaciones" ADD CONSTRAINT "invitaciones_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
┌─────────────────────────────────────────────────────────┐
│  Update available 7.9.1 -> 8.0.1                        │
│                                                         │
│  This is a major update - please follow the guide at    │
│  https://pris.ly/d/major-version-upgrade                │
│                                                         │
│  Run the following to update                            │
│    npm i --save-dev prisma@latest                       │
│    npm i @prisma/client@latest                          │
└─────────────────────────────────────────────────────────┘

