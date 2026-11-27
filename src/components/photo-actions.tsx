"use client";
import { useTransition } from "react";
import { deletePhoto, grantPhotoConsent, revokePhotoConsent } from "@/app/(app)/progreso/fotos/actions";
import { Button } from "./ui";

export function DeletePhoto({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className="text-xs text-faint hover:text-danger"
      onClick={() => { if (confirm("¿Borrar esta foto definitivamente? No se puede recuperar.")) start(() => deletePhoto(id)); }}>
      {pending ? "Borrando…" : "Borrar"}
    </button>
  );
}

export function ConsentButtons({ granted }: { granted: boolean }) {
  const [pending, start] = useTransition();
  return granted ? (
    <Button variant="danger" disabled={pending} onClick={() => { if (confirm("Se borrarán todas tus fotos de progreso. ¿Continuar?")) start(() => revokePhotoConsent()); }}>
      {pending ? "Borrando…" : "Retirar consentimiento y borrar todas mis fotos"}
    </Button>
  ) : (
    <Button disabled={pending} onClick={() => start(() => grantPhotoConsent())}>{pending ? "Guardando…" : "Acepto guardar mis fotos de forma privada"}</Button>
  );
}
