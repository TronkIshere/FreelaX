// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api/client';
import { EvidenceFileCheck } from './ContractLifecycle';
import { sha256Hex } from '@/lib/workflowContracts';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// R14 item 3: the stored file is addressed by the SHA-256 of its bytes; the UI recomputes it after download.
describe('content-addressed evidence', () => {
  let host: HTMLDivElement; let root: Root;
  beforeEach(() => { host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); });

  it('hashes bytes as lower-case hex SHA-256', async () => {
    expect(await sha256Hex(new TextEncoder().encode('abc').buffer as ArrayBuffer))
      .toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('reports a match only when the downloaded bytes have the recorded hash', async () => {
    const bytes = new TextEncoder().encode('%PDF delivered');
    const good = await sha256Hex(bytes.buffer as ArrayBuffer);
    vi.spyOn(api, 'downloadEvidenceFile').mockResolvedValue(new Blob([bytes]));
    await act(async () => root.render(<EvidenceFileCheck contractId="c" sha256={good} />));
    await act(async () => { host.querySelector('button')!.click(); });
    await vi.waitFor(() => expect(host.textContent).toContain('Nội dung khớp'));

    await act(async () => root.render(<EvidenceFileCheck contractId="c" sha256={'0'.repeat(64)} key="other" />));
    await act(async () => { host.querySelector('button')!.click(); });
    await vi.waitFor(() => expect(host.textContent).toContain('KHÔNG khớp'));
  });
});
