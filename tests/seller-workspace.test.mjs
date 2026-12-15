import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedSellerRoute, validateAssetFile, fileFormat } from '../app/lib/seller-workspace-rules.ts';

test('proxy only allows supported seller methods and resources', () => {
  assert.equal(allowedSellerRoute('POST', 'seller/products/12/publish'), true);
  assert.equal(allowedSellerRoute('PATCH', 'seller/products/12/assets/3'), true);
  assert.equal(allowedSellerRoute('DELETE', 'assets/550e8400-e29b-41d4-a716-446655440000'), true);
  for (const path of ['admin/users', 'auth/login', 'seller/../admin/users', 'seller/products/1?url=evil', 'https://evil.test', 'assets/1/delivery']) assert.equal(allowedSellerRoute('GET', path), false);
  assert.equal(allowedSellerRoute('DELETE', 'seller/products/12'), false);
  assert.equal(allowedSellerRoute('POST', 'assets/550e8400-e29b-41d4-a716-446655440000/access'), false);
});
test('file declarations reject unsafe extensions empty and oversized files', () => {
  assert.equal(validateAssetFile({ name: 'notes.TXT', size: 12 }), null);
  assert.equal(fileFormat('video.MP4').mime, 'video/mp4');
  assert.match(validateAssetFile({ name: 'image.svg', size: 12 }), /Choose/);
  assert.match(validateAssetFile({ name: 'notes.txt', size: 0 }), /empty/);
  assert.match(validateAssetFile({ name: 'notes.txt', size: 5242881 }), /5 MB/);
  assert.equal(validateAssetFile({ name: 'notes.txt', size: 5242880 }), null);
});
