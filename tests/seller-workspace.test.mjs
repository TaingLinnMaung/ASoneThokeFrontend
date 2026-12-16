import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productFormats, allowedSellerRoute, validateAssetFile, fileFormat } from '../app/lib/seller-workspace-rules.ts';

test('proxy only allows supported seller methods and resources', () => {
  assert.equal(allowedSellerRoute('POST', 'seller/products/12/publish'), true);
  assert.equal(allowedSellerRoute('PATCH', 'seller/products/12/assets/3'), true);
  assert.equal(allowedSellerRoute('DELETE', 'assets/550e8400-e29b-41d4-a716-446655440000'), true);
  for (const path of ['admin/users', 'auth/login', 'seller/../admin/users', 'seller/products/1?url=evil', 'https://evil.test', 'assets/1/delivery']) assert.equal(allowedSellerRoute('GET', path), false);
  assert.equal(allowedSellerRoute('DELETE', 'seller/products/12'), false);
  assert.equal(allowedSellerRoute('POST', 'assets/550e8400-e29b-41d4-a716-446655440000/access'), false);
});
test('file declarations reject unsafe extensions empty and oversized files', () => {
  const formats = {
    'text/plain': { type: 'text', extensions: ['txt'], max_bytes: 5242880 },
    'video/mp4': { type: 'video', extensions: ['mp4'], max_bytes: 209715200 },
  };
  assert.equal(validateAssetFile({ name: 'notes.TXT', size: 12 }, formats), null);
  assert.equal(fileFormat('video.MP4', formats).mime, 'video/mp4');
  assert.match(validateAssetFile({ name: 'image.svg', size: 12 }, formats), /Choose/);
  assert.match(validateAssetFile({ name: 'notes.txt', size: 0 }, formats), /empty/);
  assert.match(validateAssetFile({ name: 'notes.txt', size: 5242881 }, formats), /5 MiB/);
  assert.equal(validateAssetFile({ name: 'notes.txt', size: 5242880 }, formats), null);
});
test('large product overrides reserve multipart space without changing standalone rules', () => {
  const formats = { 'video/mp4': { type: 'video', extensions: ['mp4'], max_bytes: 300 * 1024 * 1024 } };
  const file = { name: 'large.mp4', size: 260 * 1024 * 1024 };
  assert.match(validateAssetFile(file, productFormats(formats)), /exceeds/);
  assert.equal(validateAssetFile(file, formats), null);
});
