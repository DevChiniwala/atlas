// Shared browser interactions use the same accessible controls a keyboard user sees.
export function sampleNotice(page) {
  return page.getByRole('note', { name: 'Sample workspace' });
}

export async function expectSample(page, { hosted = false } = {}) {
  const note = sampleNotice(page);
  await note.getByText('Sample data', { exact: true }).waitFor();
  await note.getByText('No live agent activity is shown.', { exact: false }).waitFor();
  if (hosted) {
    await note.getByText('This public demo cannot connect to your repository.', { exact: false }).waitFor();
    await note.getByText('atlas open', { exact: true }).waitFor();
  }
}

export async function openSection(page, name) {
  const nav = page.getByRole('navigation', { name: 'Dashboard sections' });
  await nav.getByRole('button', { name, exact: true }).click();
  await page.getByRole('heading', { level: 1, name, exact: true }).waitFor();
}

export async function compareTerminal(page) {
  await page.getByText('Compare the raw terminal output', { exact: true }).press('Enter');
  await compareSampleOutput(page.getByRole('figure', { name: 'Sample ATLAS integration checks' }));
}

// Site 8 exposes the same simulation directly. Newer builds put it inside
// a named disclosure, which compareTerminal must open first.
export async function compareSampleOutput(sample) {
  await sample.getByRole('button', { name: 'Without ATLAS', exact: true }).click();
  await sample.getByText('Failure found after combining').waitFor();
  await sample.getByRole('button', { name: 'With ATLAS', exact: true }).click();
  await sample.getByText('Integration blocked', { exact: false }).waitFor();
}
