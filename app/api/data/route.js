import { NextResponse } from 'next/server';
import { readDoc, readDocStrict, writeDoc, DEFAULT_EMPLOYEES } from '@/lib/db';
import { mergeDocs } from '@/lib/merge';

export async function GET() {
  const doc = await readDoc();
  return NextResponse.json(doc);
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'bad json' }, { status: 400 });
  }
  const incoming = {
    employees: Array.isArray(body.employees) ? body.employees : [...DEFAULT_EMPLOYEES],
    entries: Array.isArray(body.entries) ? body.entries : [],
    driverEntries: Array.isArray(body.driverEntries) ? body.driverEntries : [],
  };
  // Gabungkan dengan dokumen tersimpan supaya simpanan dari halaman lama /
  // perangkat lain tidak menimpa entri yang belum terlihat pengirim.
  // Bila dokumen tersimpan gagal dibaca, batalkan simpan (jangan menimpa).
  let merged;
  try {
    const serverDoc = await readDocStrict();
    merged = mergeDocs(serverDoc, incoming, {
      deletedEntryIds: body.deletedEntryIds,
      deletedDriverIds: body.deletedDriverIds,
      employeesChanged: body.employeesChanged === true,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'read failed' }, { status: 500 });
  }
  await writeDoc(merged);
  // Kembalikan dokumen hasil gabungan agar klien bisa menyegarkan tampilannya.
  return NextResponse.json({ ok: true, doc: merged });
}
