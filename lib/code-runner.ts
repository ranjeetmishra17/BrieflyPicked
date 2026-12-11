import type { TestResult } from "./types";

/**
 * DEMO ONLY: runs candidate JavaScript in the browser for local verification.
 * Production must use the isolated CodeExecutionProvider (Judge0/Piston-style
 * sandbox with CPU/memory/time/network limits). Never run untrusted code on
 * the app server.
 */
export function runTwoSumTests(code: string): TestResult[] {
  const cases: { name: string; nums: number[]; target: number; expected: number[] }[] = [
    { name: "Basic pair", nums: [2, 7, 11, 15], target: 9, expected: [0, 1] },
    { name: "Later pair", nums: [3, 2, 4], target: 6, expected: [1, 2] },
    { name: "Duplicate values", nums: [3, 3], target: 6, expected: [0, 1] },
    { name: "No pair", nums: [1, 2, 3], target: 99, expected: [] },
  ];
  let fn: unknown;
  try {
    fn = new Function(`${code}\nreturn typeof twoSum === "function" ? twoSum : undefined;`)();
  } catch (error) {
    return [{ name: "Compile", passed: false, detail: error instanceof Error ? error.message : "Code could not be parsed." }];
  }
  if (typeof fn !== "function") {
    return [{ name: "Function exists", passed: false, detail: "Define function twoSum(nums, target)." }];
  }
  return cases.map((testCase) => {
    try {
      const actual = (fn as (nums: number[], target: number) => unknown)([...testCase.nums], testCase.target);
      const passed = JSON.stringify(actual) === JSON.stringify(testCase.expected);
      return { name: testCase.name, passed, detail: `Expected ${JSON.stringify(testCase.expected)}, got ${JSON.stringify(actual)}` };
    } catch (error) {
      return { name: testCase.name, passed: false, detail: error instanceof Error ? error.message : "Runtime error" };
    }
  });
}
