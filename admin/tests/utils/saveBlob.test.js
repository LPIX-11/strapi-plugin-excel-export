import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { saveBlob } from '../../src/utils/saveBlob.js';

describe('saveBlob', () => {
  let originalCreate;
  let originalRevoke;
  let originalCreateElement;
  let createdAnchor;

  beforeEach(() => {
    originalCreate = window.URL.createObjectURL;
    originalRevoke = window.URL.revokeObjectURL;
    originalCreateElement = document.createElement;

    window.URL.createObjectURL = jest.fn(() => 'blob:fake');
    window.URL.revokeObjectURL = jest.fn();

    createdAnchor = { click: jest.fn(), href: '', download: '' };
    document.createElement = jest.fn((tag) =>
      tag === 'a' ? createdAnchor : originalCreateElement.call(document, tag)
    );
  });

  afterEach(() => {
    window.URL.createObjectURL = originalCreate;
    window.URL.revokeObjectURL = originalRevoke;
    document.createElement = originalCreateElement;
    jest.clearAllMocks();
  });

  it('creates a blob URL, sets the filename, and clicks an anchor', () => {
    const buffer = new Uint8Array([1, 2, 3]).buffer;
    saveBlob(buffer, 'export.xlsx', 'application/octet-stream');
    expect(window.URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(createdAnchor.download).toBe('export.xlsx');
    expect(createdAnchor.click).toHaveBeenCalledTimes(1);
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  });
});
