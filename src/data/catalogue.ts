/**
 * SauceDemo product catalogue: fixed reference data shared by the sorting specs (SD-104).
 *
 * One source of truth for the six product names, so specs do not each carry their own copy of the list
 * (copy-paste drift). This is NOT random factory data: the catalogue is fixed by the app.
 *
 * Specs that use these constants should still pin the tracker's literal expected list inside the test, so a
 * catalogue change or a wrong derivation fails in that test (attributed to its tracker id), not silently here.
 */

/** The six product names in Name (A to Z) order, the app's default order (SD-104 AC2). */
export const PRODUCT_NAMES_A_TO_Z: readonly string[] = Object.freeze([
  'Sauce Labs Backpack',
  'Sauce Labs Bike Light',
  'Sauce Labs Bolt T-Shirt',
  'Sauce Labs Fleece Jacket',
  'Sauce Labs Onesie',
  'Test.allTheThings() T-Shirt (Red)',
]);

/** Name (Z to A) order: derived by reversing a COPY of the A to Z list (never mutate the source). */
export const PRODUCT_NAMES_Z_TO_A: readonly string[] = Object.freeze([...PRODUCT_NAMES_A_TO_Z].reverse());
