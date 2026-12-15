// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { submitApplication, validateDocument } from './candidateService';
import {
  formatFileSize,
  updateIncidentStatus,
  uploadIncidentAttachments,
  validateAttachments,
} from './incidentService';

function file(name: string, type = 'image/jpeg', size = 1024): File {
  const created = new File(['x'], name, { type });
  Object.defineProperty(created, 'size', { value: size });
  return created;
}
const MB = 1024 * 1024;

beforeEach(() => vi.restoreAllMocks());

describe('pièces jointes d’un incident', () => {
  it.each([
    ['des fichiers valides', [file('a.jpg'), file('b.pdf', 'application/pdf')], 0, null],
    ['plus de 5 fichiers par envoi', Array.from({ length: 6 }, () => file('a.jpg')), 0, /^5 /],
    ['plus de 10 fichiers au total', [file('a.jpg'), file('b.jpg')], 9, /^10 /],
    ['un type interdit', [file('virus.exe', 'application/x-msdownload')], 0, /virus\.exe/],
    ['un fichier trop lourd', [file('photo.jpg', 'image/jpeg', 5 * MB + 1)], 0, /dépasse 5 Mo/],
  ])('contrôle %s', (_cas, files, already, expected) => {
    const error = validateAttachments(files, already);
    if (expected === null) expect(error).toBeNull();
    else expect(error).toMatch(expected);
  });

  it('envoie tous les fichiers dans une seule requête', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'i1' } });
    await uploadIncidentAttachments('i1', [file('a.jpg'), file('b.jpg')]);

    const [url, form] = post.mock.calls[0] as [string, FormData];
    expect(url).toBe('/incidents/i1/attachments');
    expect(form.getAll('files')).toHaveLength(2);
  });

  it('n’envoie pas de commentaire vide', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: {} });
    await updateIncidentStatus('i1', 'résolu', '');
    expect(put).toHaveBeenCalledWith('/incidents/i1/status', {
      status: 'résolu',
      comment: undefined,
    });
  });

  it.each([
    [512, '512 o'],
    [2048, '2 Ko'],
    [1.5 * MB, '1,5 Mo'],
  ])('affiche %d octets de façon lisible', (bytes, label) => {
    expect(formatFileSize(bytes)).toBe(label);
  });
});

describe('dossier de candidature', () => {
  it('range chaque justificatif dans sa catégorie', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'a1' } });
    await submitApplication(
      { propertyId: 'p1', occupation: 'Infirmière', monthlyIncome: 2400 },
      { identity: file('cni.pdf', 'application/pdf'), residence: file('edf.pdf') },
    );

    const form = post.mock.calls[0][1] as FormData;
    expect(form.get('monthlyIncome')).toBe('2400');
    expect((form.get('identity') as File).name).toBe('cni.pdf');
    expect((form.get('residence') as File).name).toBe('edf.pdf');
    expect(form.has('tax')).toBe(false);
    expect(form.has('comment')).toBe(false);
  });

  it('refuse un justificatif que l’API rejetterait', () => {
    expect(validateDocument(file('cni.pdf', 'application/pdf'))).toBeNull();
    expect(validateDocument(file('notes.txt', 'text/plain'))).toMatch(/notes\.txt/);
    expect(validateDocument(file('scan.jpg', 'image/jpeg', 6 * MB))).toMatch(/5 Mo/);
  });
});
