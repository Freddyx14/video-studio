'use client';

import { Button, FileButton, type ButtonProps } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';

interface Target {
  url: string;
  method: string;
  headers: Record<string, string>;
}

/** A file's name as a path may carry it: letters, digits, dots, hyphens and underscores. */
export const safeName = (name: string) => {
  const dot = name.lastIndexOf('.');
  const [stem, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot + 1).toLowerCase()] : [name, ''];
  const clean = stem.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'archivo';
  return extension ? `${clean}.${extension.replace(/[^a-z0-9]/g, '')}` : clean;
};

/**
 * Sends files from the user's computer straight to storage: ask the API where each goes, put the bytes there,
 * then confirm. The one place a file leaves the user's machine.
 */
export function UploadButton({
  children,
  accept,
  maxMegabytes,
  begin,
  confirm,
  onDone,
  ...button
}: {
  children: ReactNode;
  accept: string;
  maxMegabytes: number;
  /** Asks the API for a place to put this file. */
  begin: (file: File) => Promise<{ id: string; upload: Target }>;
  confirm: (id: string) => Promise<unknown>;
  onDone?: () => void;
} & ButtonProps) {
  const send = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) {
        if (file.size > maxMegabytes * 1024 * 1024) throw new Error(`${file.name} pesa demasiado: el límite es ${maxMegabytes} MB.`);
        const { id, upload } = await begin(file);
        const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file });
        if (!sent.ok) throw new Error(`No se pudo subir ${file.name}. Inténtalo de nuevo.`);
        await confirm(id);
      }
      return files.length;
    },
    onSuccess: (count) => {
      notifications.show({ message: count === 1 ? 'Archivo subido.' : `${count} archivos subidos.` });
      onDone?.();
    },
    onError: (error) => {
      notifications.show({ color: 'red', message: error.message });
      onDone?.();
    },
  });
  return (
    <FileButton multiple accept={accept} onChange={(files) => files.length > 0 && send.mutate(files)}>
      {(props) => (
        <Button variant="default" loading={send.isPending} {...button} {...props}>
          {children}
        </Button>
      )}
    </FileButton>
  );
}
