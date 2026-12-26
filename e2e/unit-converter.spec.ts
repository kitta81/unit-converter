import { expect, test } from '@playwright/test';

test('タイトルと既定の変換結果（30cm→inch）が表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: '単位変換ツール' })).toBeVisible();
  await expect(page.getByLabel('変換結果')).toHaveText('11.81102362 in');
});

test('入力を変えると結果が変わり、設定は再読み込みしても残る', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('変換する値').fill('2.54');
  await expect(page.getByLabel('変換結果')).toHaveText('1 in');
  // カテゴリを温度に変える（摂氏→華氏）
  await page.getByRole('combobox', { name: 'カテゴリ' }).click();
  await page.getByRole('option', { name: '温度（3単位）' }).click();
  await page.getByLabel('変換する値').fill('100');
  await expect(page.getByLabel('変換結果')).toHaveText('212 ℉');
  // 設定は保存されるが、入力値は保存されない
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'カテゴリ' })).toHaveValue('温度（3単位）');
  await expect(page.getByLabel('変換する値')).toHaveValue('30');
  await expect(page.getByLabel('変換結果')).toHaveText('86 ℉');
});

test('お気に入りに追加すると再読み込み後も残り、タップで適用できる', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'お気に入りに追加' }).click();
  const favorite = page.getByRole('button', {
    name: 'お気に入りを適用: 長さ センチメートル (cm) → インチ (in)',
  });
  await expect(favorite).toBeVisible();
  // カテゴリを変えてから再読み込みしてもお気に入りは残る
  await page.getByRole('combobox', { name: 'カテゴリ' }).click();
  await page.getByRole('option', { name: '温度（3単位）' }).click();
  await page.reload();
  await page
    .getByRole('button', { name: 'お気に入りを適用: 長さ センチメートル (cm) → インチ (in)' })
    .click();
  await expect(page.getByLabel('変換結果')).toHaveText('11.81102362 in');
});
