import type { PracticeProblem } from './types'

export const practiceProblems: PracticeProblem[] = [
  {
    id: 'practice-find-an-element',
    slug: 'find-an-element',
    title: 'Find an Element',
    difficulty: 'Beginner',
    category: 'Searching',
    description:
      'Given an array of numbers and a target value, return the index of the first occurrence of the target. If the target is not present, return -1. The array is not required to be sorted.',
    examples: [
      {
        input: 'arr = [10, 25, 7, 42, 18], target = 42',
        output: '3',
        explanation: '42 appears at index 3.',
      },
      {
        input: 'arr = [10, 25, 7, 42, 18], target = 99',
        output: '-1',
        explanation: '99 is not in the array.',
      },
      {
        input: 'arr = [5, 5, 5], target = 5',
        output: '0',
        explanation: 'Return the first matching index.',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5',
      'arr[i] and target are integers',
      'Return the smallest index if duplicates exist',
    ],
    hints: [
      'You do not need the array to be sorted for this problem.',
      'Walk from left to right and compare each value to the target.',
      'As soon as you find a match, return that index. If you finish the loop, return -1.',
    ],
    approach: [
      'Use Linear Search: inspect each element once from index 0 to n − 1.',
      'When arr[i] equals the target, return i immediately.',
      'If no element matches, return -1.',
    ],
    complexity: {
      time: 'O(n)',
      space: 'O(1)',
      notes: [
        'Best case is O(1) when the target is at the first index.',
        'Worst case scans the entire array.',
      ],
    },
    solutions: {
      python: `def linear_search(arr, target):
    for i in range(len(arr)):
        if arr[i] == target:
            return i
    return -1`,
      javascript: `function linearSearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) {
      return i;
    }
  }
  return -1;
}`,
      typescript: `function linearSearch(arr: number[], target: number): number {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) {
      return i;
    }
  }
  return -1;
}`,
    },
    relatedLessonSlug: 'linear-search',
    relatedLessonHref: '/learn/linear-search',
    tags: ['linear-search', 'arrays', 'searching', 'O(n)'],
  },
  {
    id: 'practice-find-target-sorted',
    slug: 'find-target-sorted-array',
    title: 'Find a Target in a Sorted Array',
    difficulty: 'Beginner',
    category: 'Searching',
    description:
      'Given a sorted array of numbers in non-decreasing order and a target value, return the index of the target using Binary Search. If the target is not present, return -1.',
    examples: [
      {
        input: 'arr = [3, 7, 12, 18, 24, 31, 42, 56, 68], target = 42',
        output: '6',
      },
      {
        input: 'arr = [3, 7, 12, 18, 24, 31, 42, 56, 68], target = 50',
        output: '-1',
      },
      {
        input: 'arr = [1], target = 1',
        output: '0',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5',
      'arr is sorted in non-decreasing order',
      'arr[i] and target are integers',
    ],
    hints: [
      'Because the array is sorted, half of the remaining range can be discarded after each comparison.',
      'Maintain left and right bounds and compute mid carefully to avoid overflow-style mistakes.',
      'If arr[mid] is smaller than the target, search the right half; if larger, search the left half.',
    ],
    approach: [
      'Set left = 0 and right = n − 1.',
      'While left ≤ right, compare the middle element with the target.',
      'Narrow the search range until the target is found or the range becomes empty.',
    ],
    complexity: {
      time: 'O(log n)',
      space: 'O(1)',
      notes: [
        'Requires a sorted array.',
        'Each step roughly halves the search space.',
      ],
    },
    solutions: {
      python: `def binary_search(arr, target):
    left = 0
    right = len(arr) - 1

    while left <= right:
        mid = left + (right - left) // 2

        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1`,
      javascript: `function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);

    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return -1;
}`,
      typescript: `function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);

    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return -1;
}`,
    },
    relatedLessonSlug: 'binary-search',
    relatedLessonHref: '/learn/binary-search',
    tags: ['binary-search', 'sorted-array', 'searching', 'O(log n)'],
  },
  {
    id: 'practice-two-sum-sorted',
    slug: 'two-sum-sorted',
    title: 'Find Two Numbers With a Target Sum',
    difficulty: 'Beginner',
    category: 'Array & String',
    description:
      'Given a sorted array of integers and a target sum, return the indices of two numbers that add up to the target. If no such pair exists, return [-1, -1]. Prefer an efficient two-pointer approach over checking every pair.',
    examples: [
      {
        input: 'arr = [1, 2, 3, 4, 6, 8, 9], target = 10',
        output: '[0, 6]',
        explanation: '1 + 9 = 10.',
      },
      {
        input: 'arr = [1, 2, 3, 4, 6, 8, 9], target = 100',
        output: '[-1, -1]',
      },
      {
        input: 'arr = [2, 3, 5], target = 8',
        output: '[1, 2]',
        explanation: '3 + 5 = 8.',
      },
    ],
    constraints: [
      '2 ≤ arr.length ≤ 10^5',
      'arr is sorted in non-decreasing order',
      'You may assume at most one valid answer for these practice cases',
    ],
    hints: [
      'Because the array is sorted, pointers at both ends give you directional information.',
      'If the current sum is too small, move the left pointer right. If it is too large, move the right pointer left.',
      'Stop when the pointers meet or a matching pair is found.',
    ],
    approach: [
      'Place left at the start and right at the end of the sorted array.',
      'Compare arr[left] + arr[right] with the target and move the pointers accordingly.',
      'Return the indices when the sum matches; otherwise return [-1, -1].',
    ],
    complexity: {
      time: 'O(n)',
      space: 'O(1)',
      notes: ['A nested brute-force scan would be O(n²) time.'],
    },
    solutions: {
      python: `def two_sum_sorted(arr, target):
    left = 0
    right = len(arr) - 1

    while left < right:
        current_sum = arr[left] + arr[right]

        if current_sum == target:
            return [left, right]

        if current_sum < target:
            left += 1
        else:
            right -= 1

    return [-1, -1]`,
      javascript: `function twoSumSorted(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left < right) {
    const currentSum = arr[left] + arr[right];

    if (currentSum === target) {
      return [left, right];
    }

    if (currentSum < target) {
      left += 1;
    } else {
      right -= 1;
    }
  }

  return [-1, -1];
}`,
      typescript: `function twoSumSorted(arr: number[], target: number): number[] {
  let left = 0;
  let right = arr.length - 1;

  while (left < right) {
    const currentSum = arr[left] + arr[right];

    if (currentSum === target) {
      return [left, right];
    }

    if (currentSum < target) {
      left += 1;
    } else {
      right -= 1;
    }
  }

  return [-1, -1];
}`,
    },
    relatedLessonSlug: 'two-pointers',
    relatedLessonHref: '/learn/two-pointers',
    tags: ['two-pointers', 'sorted-array', 'pair-sum', 'O(n)'],
  },
  {
    id: 'practice-max-sum-fixed-window',
    slug: 'max-sum-fixed-window',
    title: 'Maximum Sum of a Fixed-Size Subarray',
    difficulty: 'Beginner',
    category: 'Array & String',
    description:
      'Given an array of integers and a positive window size k, return the maximum sum of any contiguous subarray of length k. If the input is invalid (empty array, non-positive k, or k larger than the array), return 0.',
    examples: [
      {
        input: 'arr = [2, 1, 5, 1, 3, 2], k = 3',
        output: '9',
        explanation: 'Subarray [5, 1, 3] sums to 9.',
      },
      {
        input: 'arr = [1, 2, 3, 4, 5], k = 2',
        output: '9',
        explanation: 'Subarray [4, 5] sums to 9.',
      },
      {
        input: 'arr = [1, 2], k = 3',
        output: '0',
        explanation: 'Window size exceeds array length.',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5',
      'k is an integer',
      'Array values are integers (may be negative)',
    ],
    hints: [
      'Recomputing the sum of every window from scratch is correct but slower than necessary.',
      'After the first window sum, slide by subtracting the outgoing element and adding the incoming one.',
      'Track the maximum window sum seen so far.',
    ],
    approach: [
      'Validate the inputs, then compute the sum of the first window of size k.',
      'Slide the window across the array, updating the running sum in O(1) per step.',
      'Return the largest window sum observed.',
    ],
    complexity: {
      time: 'O(n)',
      space: 'O(1)',
      notes: [
        'Fixed-size sliding window avoids O(n · k) repeated summing.',
      ],
    },
    solutions: {
      python: `def max_sum_subarray(arr, window_size):
    if (
        not arr
        or window_size <= 0
        or window_size > len(arr)
    ):
        return 0

    window_sum = sum(arr[:window_size])
    max_sum = window_sum

    for i in range(window_size, len(arr)):
        window_sum += arr[i]
        window_sum -= arr[i - window_size]
        max_sum = max(max_sum, window_sum)

    return max_sum`,
      javascript: `function maxSumSubarray(arr, windowSize) {
  if (
    arr.length === 0 ||
    windowSize <= 0 ||
    windowSize > arr.length
  ) {
    return 0;
  }

  let windowSum = 0;
  for (let i = 0; i < windowSize; i += 1) {
    windowSum += arr[i];
  }

  let maxSum = windowSum;
  for (let i = windowSize; i < arr.length; i += 1) {
    windowSum += arr[i];
    windowSum -= arr[i - windowSize];
    maxSum = Math.max(maxSum, windowSum);
  }

  return maxSum;
}`,
      typescript: `function maxSumSubarray(arr: number[], windowSize: number): number {
  if (
    arr.length === 0 ||
    windowSize <= 0 ||
    windowSize > arr.length
  ) {
    return 0;
  }

  let windowSum = 0;
  for (let i = 0; i < windowSize; i += 1) {
    windowSum += arr[i]!;
  }

  let maxSum = windowSum;
  for (let i = windowSize; i < arr.length; i += 1) {
    windowSum += arr[i]!;
    windowSum -= arr[i - windowSize]!;
    maxSum = Math.max(maxSum, windowSum);
  }

  return maxSum;
}`,
    },
    relatedLessonSlug: 'sliding-window',
    relatedLessonHref: '/learn/sliding-window',
    tags: ['sliding-window', 'subarray', 'fixed-window', 'O(n)'],
  },
  {
    id: 'practice-range-sum-queries',
    slug: 'range-sum-queries',
    title: 'Range Sum Queries',
    difficulty: 'Beginner',
    category: 'Array & String',
    description:
      'Build a prefix-sum structure for an integer array so that the sum of any inclusive range [left, right] can be answered efficiently. Implement both building the prefix array and answering a single range query.',
    examples: [
      {
        input:
          'arr = [2, 4, 1, 6, 3, 5]; query left = 1, right = 4',
        output: 'prefix = [0, 2, 6, 7, 13, 16, 21]; range sum = 14',
        explanation: '4 + 1 + 6 + 3 = 14.',
      },
      {
        input:
          'arr = [2, 4, 1, 6, 3, 5]; query left = 0, right = 5',
        output: '21',
        explanation: 'Sum of the entire array.',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5',
      '0 ≤ left ≤ right < arr.length',
      'Array values are integers',
    ],
    hints: [
      'Store cumulative totals so a range becomes a subtraction of two prefix values.',
      'A common layout uses prefix[0] = 0 and prefix[i + 1] = prefix[i] + arr[i].',
      'Then sum(left, right) = prefix[right + 1] − prefix[left].',
    ],
    approach: [
      'Precompute a prefix array of length n + 1 in a single O(n) pass.',
      'Answer each query in O(1) using the prefix difference formula.',
      'This is ideal when many range-sum queries share the same static array.',
    ],
    complexity: {
      time: 'O(n) prep + O(1) per query',
      space: 'O(n)',
      notes: [
        'Useful when the array is mostly static and queries are frequent.',
      ],
    },
    solutions: {
      python: `def build_prefix_sum(arr):
    prefix = [0] * (len(arr) + 1)

    for i in range(len(arr)):
        prefix[i + 1] = prefix[i] + arr[i]

    return prefix


def range_sum(prefix, left, right):
    return prefix[right + 1] - prefix[left]`,
      javascript: `function buildPrefixSum(arr) {
  const prefix = new Array(arr.length + 1).fill(0);

  for (let i = 0; i < arr.length; i += 1) {
    prefix[i + 1] = prefix[i] + arr[i];
  }

  return prefix;
}

function rangeSum(prefix, left, right) {
  return prefix[right + 1] - prefix[left];
}`,
      typescript: `function buildPrefixSum(arr: number[]): number[] {
  const prefix = new Array(arr.length + 1).fill(0);

  for (let i = 0; i < arr.length; i += 1) {
    prefix[i + 1] = prefix[i]! + arr[i]!;
  }

  return prefix;
}

function rangeSum(
  prefix: number[],
  left: number,
  right: number,
): number {
  return prefix[right + 1]! - prefix[left]!;
}`,
    },
    relatedLessonSlug: 'prefix-sum',
    relatedLessonHref: '/learn/prefix-sum',
    tags: ['prefix-sum', 'range-query', 'arrays', 'O(1)-query'],
  },
  {
    id: 'practice-most-frequent-number',
    slug: 'most-frequent-number',
    title: 'Find the Most Frequent Number',
    difficulty: 'Beginner',
    category: 'Array & String',
    description:
      'Given an array of integers, return the value that appears most frequently. If the array is empty, return null. If multiple values share the highest frequency, return the one that appears first when scanning left to right among those with the maximum count (as in the lesson reference).',
    examples: [
      {
        input: 'arr = [2, 1, 2, 3, 1, 2, 4]',
        output: '2',
        explanation: '2 appears three times; others appear less often.',
      },
      {
        input: 'arr = []',
        output: 'null',
      },
      {
        input: 'arr = [7]',
        output: '7',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5',
      'Array values are integers',
    ],
    hints: [
      'Counting occurrences once is enough; you do not need nested scans for every value.',
      'A hash map (dictionary / Map) stores value → frequency in expected O(1) updates.',
      'After building frequencies, scan again (or while counting) to find the max frequency value.',
    ],
    approach: [
      'Build a frequency map of all values.',
      'Track the value whose frequency is highest.',
      'Return that value, or null for an empty input.',
    ],
    complexity: {
      time: 'O(n) expected',
      space: 'O(k)',
      notes: [
        'k is the number of distinct values in the array.',
      ],
    },
    solutions: {
      python: `def build_frequency_map(arr):
    frequency = {}

    for value in arr:
        frequency[value] = frequency.get(value, 0) + 1

    return frequency


def find_most_frequent(arr):
    if not arr:
        return None

    frequency = build_frequency_map(arr)
    most_frequent = arr[0]

    for value in arr:
        if frequency[value] > frequency[most_frequent]:
            most_frequent = value

    return most_frequent`,
      javascript: `function buildFrequencyMap(arr) {
  const frequency = new Map();

  for (const value of arr) {
    const currentCount = frequency.get(value) ?? 0;
    frequency.set(value, currentCount + 1);
  }

  return frequency;
}

function findMostFrequent(arr) {
  if (arr.length === 0) {
    return null;
  }

  const frequency = buildFrequencyMap(arr);
  let mostFrequent = arr[0];

  for (const value of arr) {
    if (frequency.get(value) > frequency.get(mostFrequent)) {
      mostFrequent = value;
    }
  }

  return mostFrequent;
}`,
      typescript: `function buildFrequencyMap(
  arr: number[],
): Map<number, number> {
  const frequency = new Map<number, number>();

  for (const value of arr) {
    const currentCount = frequency.get(value) ?? 0;
    frequency.set(value, currentCount + 1);
  }

  return frequency;
}

function findMostFrequent(arr: number[]): number | null {
  if (arr.length === 0) {
    return null;
  }

  const frequency = buildFrequencyMap(arr);
  let mostFrequent = arr[0]!;

  for (const value of arr) {
    if (
      (frequency.get(value) ?? 0) >
      (frequency.get(mostFrequent) ?? 0)
    ) {
      mostFrequent = value;
    }
  }

  return mostFrequent;
}`,
    },
    relatedLessonSlug: 'frequency-counting',
    relatedLessonHref: '/learn/frequency-counting',
    tags: ['frequency-counting', 'hash-map', 'arrays', 'O(n)'],
  },
  {
    id: 'practice-maximum-subarray-sum',
    slug: 'maximum-subarray-sum',
    title: 'Maximum Subarray Sum',
    difficulty: 'Intermediate',
    category: 'Array & String',
    description:
      'Given a non-empty array of integers (which may include negatives), find a contiguous subarray with the largest sum. Return the maximum sum together with the start and end indices of that subarray. For an empty array, return null.',
    examples: [
      {
        input: 'arr = [-2, 1, -3, 4, -1, 2, 1, -5, 4]',
        output: '{ maxSum: 6, start: 3, end: 6 }',
        explanation: 'The subarray [4, -1, 2, 1] sums to 6.',
      },
      {
        input: 'arr = [-3, -1, -2]',
        output: '{ maxSum: -1, start: 1, end: 1 }',
        explanation: 'When all values are negative, the best subarray is the largest single element.',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5',
      'Array values are integers and may be negative',
      'Empty input should return null',
    ],
    hints: [
      'You do not need to check every possible subarray explicitly.',
      'At each index, decide whether to extend the previous running sum or start a new subarray here.',
      'Keep a separate best sum (and its indices) while scanning once from left to right.',
    ],
    approach: [
      'Use Kadane’s algorithm: maintain currentSum and bestSum while iterating.',
      'Reset the current start when starting a new candidate subarray.',
      'Update bestStart and bestEnd whenever currentSum improves bestSum.',
    ],
    complexity: {
      time: 'O(n)',
      space: 'O(1)',
      notes: [
        'Returning indices does not change the asymptotic auxiliary space.',
      ],
    },
    solutions: {
      python: `def max_subarray(arr):
    if not arr:
        return None

    current_sum = arr[0]
    best_sum = arr[0]
    current_start = 0
    best_start = 0
    best_end = 0

    for i in range(1, len(arr)):
        if arr[i] > current_sum + arr[i]:
            current_sum = arr[i]
            current_start = i
        else:
            current_sum += arr[i]

        if current_sum > best_sum:
            best_sum = current_sum
            best_start = current_start
            best_end = i

    return {
        "max_sum": best_sum,
        "start": best_start,
        "end": best_end,
    }`,
      javascript: `function maxSubarray(arr) {
  if (arr.length === 0) {
    return null;
  }

  let currentSum = arr[0];
  let bestSum = arr[0];
  let currentStart = 0;
  let bestStart = 0;
  let bestEnd = 0;

  for (let i = 1; i < arr.length; i += 1) {
    if (arr[i] > currentSum + arr[i]) {
      currentSum = arr[i];
      currentStart = i;
    } else {
      currentSum += arr[i];
    }

    if (currentSum > bestSum) {
      bestSum = currentSum;
      bestStart = currentStart;
      bestEnd = i;
    }
  }

  return {
    maxSum: bestSum,
    start: bestStart,
    end: bestEnd,
  };
}`,
      typescript: `type MaxSubarrayResult = {
  maxSum: number;
  start: number;
  end: number;
};

function maxSubarray(arr: number[]): MaxSubarrayResult | null {
  if (arr.length === 0) {
    return null;
  }

  let currentSum = arr[0]!;
  let bestSum = arr[0]!;
  let currentStart = 0;
  let bestStart = 0;
  let bestEnd = 0;

  for (let i = 1; i < arr.length; i += 1) {
    const value = arr[i]!;

    if (value > currentSum + value) {
      currentSum = value;
      currentStart = i;
    } else {
      currentSum += value;
    }

    if (currentSum > bestSum) {
      bestSum = currentSum;
      bestStart = currentStart;
      bestEnd = i;
    }
  }

  return {
    maxSum: bestSum,
    start: bestStart,
    end: bestEnd,
  };
}`,
    },
    relatedLessonSlug: 'kadanes-algorithm',
    relatedLessonHref: '/learn/kadanes-algorithm',
    tags: ['kadane', 'maximum-subarray', 'dynamic-thinking', 'O(n)'],
  },
  {
    id: 'practice-longest-substring-no-repeat',
    slug: 'longest-substring-no-repeat',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Intermediate',
    category: 'Array & String',
    description:
      'Given a string, find the length of the longest contiguous substring that contains no repeating characters. Also return the start and end indices of one such substring (as in the lesson reference). For an empty string, length is 0.',
    examples: [
      {
        input: 's = "abcabcbb"',
        output: '{ length: 3, start: 0, end: 2 }',
        explanation: 'One longest substring is "abc".',
      },
      {
        input: 's = "pwwkew"',
        output: '{ length: 3, start: 2, end: 4 }',
        explanation: 'One longest substring is "wke".',
      },
      {
        input: 's = ""',
        output: '{ length: 0, start: 0, end: -1 }',
      },
    ],
    constraints: [
      '0 ≤ s.length ≤ 10^5',
      'Characters are ordinary BMP characters (as in the lesson)',
    ],
    hints: [
      'A variable-size sliding window works well for “longest substring with property X”.',
      'Keep a set (or map) of characters currently inside the window.',
      'When a duplicate appears, shrink from the left until the window is valid again.',
    ],
    approach: [
      'Expand a right pointer across the string while maintaining uniqueness in the window.',
      'When a repeat is found, advance left and remove characters until the conflict is gone.',
      'Track the best window length and its indices.',
    ],
    complexity: {
      time: 'O(n) expected',
      space: 'O(k)',
      notes: [
        'k is the number of distinct characters in the window (at most alphabet size, or n).',
      ],
    },
    solutions: {
      python: `def longest_substring_without_repeating(value):
    seen = set()
    left = 0
    best_start = 0
    best_end = -1

    for right in range(len(value)):
        while value[right] in seen:
            seen.remove(value[left])
            left += 1

        seen.add(value[right])

        if right - left > best_end - best_start:
            best_start = left
            best_end = right

    if best_end == -1:
        return {"length": 0, "start": 0, "end": -1}

    return {
        "length": best_end - best_start + 1,
        "start": best_start,
        "end": best_end,
    }`,
      javascript: `function longestSubstringWithoutRepeating(value) {
  const seen = new Set();
  let left = 0;
  let bestStart = 0;
  let bestEnd = -1;

  for (let right = 0; right < value.length; right += 1) {
    while (seen.has(value[right])) {
      seen.delete(value[left]);
      left += 1;
    }

    seen.add(value[right]);

    if (right - left > bestEnd - bestStart) {
      bestStart = left;
      bestEnd = right;
    }
  }

  return {
    length: bestEnd >= bestStart ? bestEnd - bestStart + 1 : 0,
    start: bestStart,
    end: bestEnd,
  };
}`,
      typescript: `type LongestSubstringResult = {
  length: number;
  start: number;
  end: number;
};

function longestSubstringWithoutRepeating(
  value: string,
): LongestSubstringResult {
  const seen = new Set<string>();
  let left = 0;
  let bestStart = 0;
  let bestEnd = -1;

  for (let right = 0; right < value.length; right += 1) {
    while (seen.has(value[right]!)) {
      seen.delete(value[left]!);
      left += 1;
    }

    seen.add(value[right]!);

    if (right - left > bestEnd - bestStart) {
      bestStart = left;
      bestEnd = right;
    }
  }

  return {
    length: bestEnd >= bestStart ? bestEnd - bestStart + 1 : 0,
    start: bestStart,
    end: bestEnd,
  };
}`,
    },
    relatedLessonSlug: 'longest-substring-without-repeating-characters',
    relatedLessonHref: '/learn/longest-substring-without-repeating-characters',
    tags: ['sliding-window', 'strings', 'hash-set', 'O(n)'],
  },
  {
    id: 'practice-valid-anagram',
    slug: 'valid-anagram',
    title: 'Valid Anagram',
    difficulty: 'Beginner',
    category: 'Array & String',
    description:
      'Given two strings, determine whether they are anagrams of each other under exact comparison: same characters with the same frequencies. Comparison is case-sensitive and does not ignore spaces or punctuation.',
    examples: [
      {
        input: 'first = "listen", second = "silent"',
        output: 'true',
      },
      {
        input: 'first = "rat", second = "car"',
        output: 'false',
      },
      {
        input: 'first = "a", second = "A"',
        output: 'false',
        explanation: 'Case differs, so they are not anagrams under exact rules.',
      },
      {
        input: 'first = "", second = ""',
        output: 'true',
      },
    ],
    constraints: [
      '0 ≤ first.length, second.length ≤ 10^5',
      'Ordinary BMP characters (as in the lesson)',
    ],
    hints: [
      'Strings of different lengths cannot be anagrams.',
      'Count characters from the first string, then decrement while scanning the second.',
      'If a needed count would go negative, the multisets do not match.',
    ],
    approach: [
      'Reject immediately when lengths differ.',
      'Build a frequency map from the first string.',
      'Decrement counts using the second string; return true only if every decrement succeeds.',
    ],
    complexity: {
      time: 'O(n) expected',
      space: 'O(k)',
      notes: ['k is the number of distinct characters involved.'],
    },
    solutions: {
      python: `def is_valid_anagram(first, second):
    if len(first) != len(second):
        return False

    frequency = {}

    for char in first:
        frequency[char] = frequency.get(char, 0) + 1

    for char in second:
        if frequency.get(char, 0) == 0:
            return False
        frequency[char] -= 1

    return True`,
      javascript: `function isValidAnagram(first, second) {
  if (first.length !== second.length) {
    return false;
  }

  const frequency = new Map();

  for (const char of first) {
    frequency.set(char, (frequency.get(char) ?? 0) + 1);
  }

  for (const char of second) {
    const count = frequency.get(char) ?? 0;
    if (count === 0) {
      return false;
    }
    frequency.set(char, count - 1);
  }

  return true;
}`,
      typescript: `function isValidAnagram(first: string, second: string): boolean {
  if (first.length !== second.length) {
    return false;
  }

  const frequency = new Map<string, number>();

  for (const char of first) {
    frequency.set(char, (frequency.get(char) ?? 0) + 1);
  }

  for (const char of second) {
    const count = frequency.get(char) ?? 0;
    if (count === 0) {
      return false;
    }
    frequency.set(char, count - 1);
  }

  return true;
}`,
    },
    relatedLessonSlug: 'valid-anagram',
    relatedLessonHref: '/learn/valid-anagram',
    tags: ['anagram', 'frequency-counting', 'strings', 'hash-map'],
  },
  {
    id: 'practice-group-anagrams',
    slug: 'group-anagrams',
    title: 'Group Anagrams',
    difficulty: 'Intermediate',
    category: 'Array & String',
    description:
      'Given an array of strings, group the anagrams together. Two words belong in the same group when they contain the same characters with the same frequencies (exact, case-sensitive comparison). Return the groups as an array of arrays. Group order and order within a group may follow insertion order from a single left-to-right pass.',
    examples: [
      {
        input: 'words = ["eat", "tea", "tan", "ate", "nat", "bat"]',
        output: '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]',
        explanation: 'Groups share the same sorted character signature.',
      },
      {
        input: 'words = ["a", "A"]',
        output: '[["a"], ["A"]]',
        explanation: 'Case-sensitive: "a" and "A" are different.',
      },
      {
        input: 'words = []',
        output: '[]',
      },
    ],
    constraints: [
      '0 ≤ words.length ≤ 10^4',
      '0 ≤ words[i].length ≤ 100',
      'Ordinary BMP characters (as in the lesson)',
    ],
    hints: [
      'Words that are anagrams share a canonical signature.',
      'Sorting the characters of a word is a simple signature for grouping.',
      'Use a map from signature → list of words, then return the map values.',
    ],
    approach: [
      'For each word, compute a signature (sorted characters).',
      'Append the word to the bucket for that signature.',
      'Return all buckets as the grouped result.',
    ],
    complexity: {
      time: 'O(n × m log m)',
      space: 'O(n × m)',
      notes: [
        'n is the number of words; m is the maximum word length when sorting each word.',
      ],
    },
    solutions: {
      python: `def group_anagrams(words):
    groups = {}

    for word in words:
        signature = "".join(sorted(word))

        if signature not in groups:
            groups[signature] = []

        groups[signature].append(word)

    return list(groups.values())`,
      javascript: `function groupAnagrams(words) {
  const groups = new Map();

  for (const word of words) {
    const signature = [...word].sort().join("");

    if (!groups.has(signature)) {
      groups.set(signature, []);
    }

    groups.get(signature).push(word);
  }

  return [...groups.values()];
}`,
      typescript: `function wordSignature(word: string): string {
  return [...word].sort().join("");
}

function groupAnagrams(words: string[]): string[][] {
  const groups = new Map<string, string[]>();

  for (const word of words) {
    const signature = wordSignature(word);
    const bucket = groups.get(signature);

    if (bucket === undefined) {
      groups.set(signature, [word]);
    } else {
      bucket.push(word);
    }
  }

  return [...groups.values()];
}`,
    },
    relatedLessonSlug: 'group-anagrams',
    relatedLessonHref: '/learn/group-anagrams',
    tags: ['anagram', 'grouping', 'hash-map', 'sorting'],
  },
  {
    id: 'practice-compress-coordinates',
    slug: 'compress-coordinates',
    title: 'Compress Coordinates',
    difficulty: 'Intermediate',
    category: 'Data Structures',
    description:
      'Given an array of integers (possibly large, negative, or duplicated), return the zero-based compressed ranks of each element. Equal values must share the same rank. Also be able to restore an original value from a rank and answer lower/upper bound queries on the sorted unique coordinates.',
    examples: [
      {
        input: 'values = [1000000000, -50, 500, 1000000000, 7]',
        output: 'compressed = [3, 0, 2, 3, 1]',
        explanation:
          'Sorted unique = [-50, 7, 500, 1000000000]. Both 1000000000 values map to rank 3.',
      },
      {
        input: 'values = [5, 1, 5, 3, 1]',
        output: 'compressed = [2, 0, 2, 1, 0]',
        explanation: 'Duplicates share ranks: both 5s → 2, both 1s → 0.',
      },
      {
        input: 'values = [-100, 0, 50, -100, 7]',
        output: 'compressed = [0, 1, 3, 0, 2]',
        explanation: 'Negatives and zero sort normally before positive values.',
      },
      {
        input:
          'unique = [-50, 7, 500, 1000000000], restore index = 3; lowerBound(8); upperBound(7)',
        output: '1000000000; 2; 2',
        explanation:
          'Reverse map uses sorted unique. lowerBound is first ≥ target; upperBound is first > target.',
      },
      {
        input: 'Do 1000000000 and 500 share a compressed index in the lesson example?',
        output: 'false',
        explanation: 'Only equal original values share a rank.',
      },
      {
        input:
          'Why can compression not preserve the numeric gap between -50 and 1000000000?',
        output:
          'Ranks only encode order among distinct values; adjacent ranks can replace arbitrarily large gaps.',
        explanation:
          'Distance in rank space is unrelated to distance in value space.',
      },
    ],
    constraints: [
      '0 ≤ values.length ≤ 10^5',
      'values[i] are safe integers (within Number.MIN_SAFE_INTEGER … Number.MAX_SAFE_INTEGER when using JavaScript number)',
      'Use zero-based ranks',
      'Do not mutate the input array',
    ],
    hints: [
      'Copy the values, sort ascending, then drop consecutive duplicates.',
      'Build a Map from unique value → index, then rewrite the original array.',
      'Keep the sorted unique list so restoreValue(i) is unique[i].',
      'lowerBound: first i with unique[i] ≥ target. upperBound: first i with unique[i] > target.',
    ],
    approach: [
      'Collect all values and sort a copy ascending.',
      'Remove duplicates to obtain sortedUnique.',
      'Assign each unique value a compact zero-based index in a Map.',
      'Map every original value through the Map to build the compressed array.',
      'Use sortedUnique for reverse mapping and binary-search bounds.',
    ],
    complexity: {
      time: 'O(n log n)',
      space: 'O(n)',
      notes: [
        'Sorting dominates. Map construction and rewriting are O(n) expected afterward.',
      ],
    },
    solutions: {
      python: `def compress(values):
    sorted_unique = sorted(set(values))
    value_to_index = {value: i for i, value in enumerate(sorted_unique)}
    return [value_to_index[v] for v in values]

def restore(sorted_unique, index):
    if 0 <= index < len(sorted_unique):
        return sorted_unique[index]
    return None

def lower_bound(sorted_values, target):
    lo, hi = 0, len(sorted_values)
    while lo < hi:
        mid = (lo + hi) // 2
        if sorted_values[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo

def upper_bound(sorted_values, target):
    lo, hi = 0, len(sorted_values)
    while lo < hi:
        mid = (lo + hi) // 2
        if sorted_values[mid] <= target:
            lo = mid + 1
        else:
            hi = mid
    return lo`,
      javascript: `function compress(values) {
  const sortedUnique = [...new Set(values)].sort((a, b) => a - b);
  const valueToIndex = new Map(sortedUnique.map((v, i) => [v, i]));
  return values.map((v) => valueToIndex.get(v));
}

function restore(sortedUnique, index) {
  if (!Number.isInteger(index) || index < 0 || index >= sortedUnique.length) {
    return null;
  }
  return sortedUnique[index];
}

function lowerBound(sortedValues, target) {
  let lo = 0;
  let hi = sortedValues.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedValues[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function upperBound(sortedValues, target) {
  let lo = 0;
  let hi = sortedValues.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedValues[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
      typescript: `function compress(values: readonly number[]): number[] {
  const sortedUnique = [...new Set(values)].sort((a, b) => a - b)
  const valueToIndex = new Map(sortedUnique.map((v, i) => [v, i]))
  return values.map((v) => valueToIndex.get(v)!)
}

function restore(
  sortedUnique: readonly number[],
  index: number,
): number | null {
  if (!Number.isInteger(index) || index < 0 || index >= sortedUnique.length) {
    return null
  }
  return sortedUnique[index]!
}

function lowerBound(sortedValues: readonly number[], target: number): number {
  let lo = 0
  let hi = sortedValues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sortedValues[mid]! < target) lo = mid + 1
    else hi = mid
  }
  return lo
}

function upperBound(sortedValues: readonly number[], target: number): number {
  let lo = 0
  let hi = sortedValues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sortedValues[mid]! <= target) lo = mid + 1
    else hi = mid
  }
  return lo
}`,
    },
    relatedLessonSlug: 'coordinate-compression',
    relatedLessonHref: '/learn/coordinate-compression',
    tags: [
      'coordinate-compression',
      'ranking',
      'binary-search',
      'fenwick-tree',
      'segment-tree',
    ],
  },
  {
    id: 'practice-count-inversions',
    slug: 'count-inversions',
    title: 'Count Inversions',
    difficulty: 'Intermediate',
    category: 'Data Structures',
    description:
      'Given an array of integers, count the number of inversions: pairs of indices (i, j) with i < j and arr[i] > arr[j]. Equal values are not inversions. You may use brute force for tiny inputs, or Merge Sort / Fenwick Tree + coordinate compression for O(n log n). Do not mutate the input.',
    examples: [
      {
        input: 'arr = [3, 1, 2]',
        output: '2',
        explanation: 'Inversions: (3,1) and (3,2).',
      },
      {
        input: 'arr = [2, 4, 1, 3, 5]',
        output: '3',
        explanation: 'Inversions: (2,1), (4,1), (4,3).',
      },
      {
        input: 'arr = [5, 4, 3, 2, 1]',
        output: '10',
        explanation: 'Reverse-sorted: every pair is an inversion (n(n−1)/2).',
      },
      {
        input: 'arr = [1, 2, 3, 4, 5]',
        output: '0',
        explanation: 'Already sorted — no inversions.',
      },
      {
        input: 'Why do duplicate values not form inversions?',
        output:
          'An inversion requires arr[i] > arr[j] (strictly greater). Equals fail that test.',
        explanation:
          'Merge Sort uses ≤ when taking from the left; Fenwick queries strictly smaller ranks.',
      },
      {
        input:
          'During a Merge Sort merge of left [2, 4] and right [1] (mid = 1, leftPointer = 0), what contribution is added when taking 1 from the right?',
        output: '2',
        explanation:
          'mid − leftPointer + 1 = 1 − 0 + 1 = 2. One comparison represents two inversions: (2,1) and (4,1).',
      },
      {
        input:
          'For Fenwick ranks, which prefix query counts strictly smaller already-seen values for rank r (r > 0)?',
        output: 'prefixSum(r - 1)',
        explanation:
          'Querying up to r − 1 excludes the current rank, so equals do not contribute.',
      },
      {
        input: 'Why does processing right to left make Fenwick inversion counting easier?',
        output:
          'Elements already in the tree sit to the right of the current index, so “smaller already seen” means “smaller with a larger index” — an inversion.',
        explanation:
          'Left-to-right needs a different query (count larger on the left) and is easier to get wrong.',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5 for the O(n log n) methods',
      'Values are safe integers when using JavaScript number',
      'Do not mutate the input array',
      'Equal values must not contribute to the inversion count',
    ],
    hints: [
      'Brute force: nested loops with i < j and arr[i] > arr[j].',
      'Merge Sort: when taking from the right, add mid − leftPointer + 1.',
      'Fenwick: compress → walk right to left → query strictly smaller → update.',
      'Cross-check all three approaches on small arrays.',
    ],
    approach: [
      'Start from the definition: count pairs that are out of sorted order.',
      'For O(n log n), either extend Merge Sort’s merge or maintain a Fenwick frequency tree over ranks.',
      'Keep merges stable (≤) and Fenwick queries strictly smaller so duplicates never count.',
      'Work on copies / immutable snapshots so the original input is unchanged.',
    ],
    complexity: {
      time: 'O(n log n) optimized · O(n²) brute force',
      space: 'O(n) optimized · O(1) brute force',
      notes: [
        'Compression for Fenwick is O(n log n). Each query/update is O(log n).',
      ],
    },
    solutions: {
      python: `def count_inversions(arr):
    def merge_and_count(a, buf, lo, mid, hi):
        left, right, write, inv = lo, mid + 1, lo, 0
        while left <= mid and right <= hi:
            if a[left] <= a[right]:
                buf[write] = a[left]
                left += 1
            else:
                inv += mid - left + 1
                buf[write] = a[right]
                right += 1
            write += 1
        while left <= mid:
            buf[write] = a[left]
            left += 1
            write += 1
        while right <= hi:
            buf[write] = a[right]
            right += 1
            write += 1
        for i in range(lo, hi + 1):
            a[i] = buf[i]
        return inv

    def sort_and_count(a, buf, lo, hi):
        if lo >= hi:
            return 0
        mid = (lo + hi) // 2
        return (
            sort_and_count(a, buf, lo, mid)
            + sort_and_count(a, buf, mid + 1, hi)
            + merge_and_count(a, buf, lo, mid, hi)
        )

    working = list(arr)
    buf = [0] * len(arr)
    if not working:
        return 0
    return sort_and_count(working, buf, 0, len(working) - 1)`,
      javascript: `function countInversions(arr) {
  const working = [...arr];
  const buffer = new Array(arr.length);

  function mergeAndCount(lo, mid, hi) {
    let left = lo, right = mid + 1, write = lo, inv = 0;
    while (left <= mid && right <= hi) {
      if (working[left] <= working[right]) {
        buffer[write++] = working[left++];
      } else {
        inv += mid - left + 1;
        buffer[write++] = working[right++];
      }
    }
    while (left <= mid) buffer[write++] = working[left++];
    while (right <= hi) buffer[write++] = working[right++];
    for (let i = lo; i <= hi; i++) working[i] = buffer[i];
    return inv;
  }

  function sortAndCount(lo, hi) {
    if (lo >= hi) return 0;
    const mid = (lo + hi) >> 1;
    return (
      sortAndCount(lo, mid) +
      sortAndCount(mid + 1, hi) +
      mergeAndCount(lo, mid, hi)
    );
  }

  if (working.length === 0) return 0;
  return sortAndCount(0, working.length - 1);
}`,
      typescript: `function countInversions(arr: readonly number[]): number {
  const working = [...arr]
  const buffer = new Array<number>(arr.length)

  function mergeAndCount(lo: number, mid: number, hi: number): number {
    let left = lo
    let right = mid + 1
    let write = lo
    let inv = 0
    while (left <= mid && right <= hi) {
      if (working[left]! <= working[right]!) {
        buffer[write++] = working[left++]!
      } else {
        inv += mid - left + 1
        buffer[write++] = working[right++]!
      }
    }
    while (left <= mid) buffer[write++] = working[left++]!
    while (right <= hi) buffer[write++] = working[right++]!
    for (let i = lo; i <= hi; i += 1) working[i] = buffer[i]!
    return inv
  }

  function sortAndCount(lo: number, hi: number): number {
    if (lo >= hi) return 0
    const mid = (lo + hi) >> 1
    return (
      sortAndCount(lo, mid) +
      sortAndCount(mid + 1, hi) +
      mergeAndCount(lo, mid, hi)
    )
  }

  if (working.length === 0) return 0
  return sortAndCount(0, working.length - 1)
}`,
    },
    relatedLessonSlug: 'inversion-count',
    relatedLessonHref: '/learn/inversion-count',
    tags: [
      'inversion-count',
      'merge-sort',
      'fenwick-tree',
      'coordinate-compression',
      'divide-and-conquer',
    ],
  },
  {
    id: 'practice-count-smaller-elements',
    slug: 'count-smaller-elements',
    title: 'Count Smaller Elements to the Right',
    difficulty: 'Intermediate',
    category: 'Data Structures',
    description:
      'Given an integer array, return an array where each position contains the number of strictly smaller elements appearing to the right of the corresponding original element. Equal values do not count. You may use brute force for tiny inputs, or Merge Sort / Fenwick Tree + coordinate compression for O(n log n). Do not mutate the input.',
    examples: [
      {
        input: 'arr = [5, 2, 6, 1]',
        output: '[2, 1, 1, 0]',
        explanation:
          '5 sees smaller 2 and 1; 2 sees 1; 6 sees 1; 1 sees nothing to the right.',
      },
      {
        input: 'arr = [3, 2, 1]',
        output: '[2, 1, 0]',
        explanation: 'Reverse-sorted: every later value is smaller.',
      },
      {
        input: 'arr = [2, 2, 2]',
        output: '[0, 0, 0]',
        explanation: 'Equal values are not strictly smaller.',
      },
      {
        input: 'arr = [-1, -2, 0]',
        output: '[1, 0, 0]',
        explanation: '-1 sees smaller -2; -2 and 0 have no smaller values to the right.',
      },
      {
        input: 'Why do equal elements not count?',
        output:
          'The problem asks for strictly smaller values. Equals fail arr[j] < arr[i].',
        explanation:
          'Merge Sort takes the left value when values are equal; Fenwick queries strictly smaller ranks.',
      },
      {
        input:
          'For Fenwick ranks, which prefix query counts strictly smaller already-seen values for rank r (r > 0)?',
        output: 'prefixSum(r - 1)',
        explanation:
          'Querying up to r − 1 excludes the current rank, so equals do not contribute.',
      },
      {
        input: 'How are original indices preserved in the Merge Sort approach?',
        output:
          'Each value travels as (value, originalIndex). Moved-right counts are added to result[originalIndex].',
        explanation:
          'After halves are sorted, working positions no longer match original order, so the stored index is required.',
      },
      {
        input: 'Compare brute force and the optimized approaches.',
        output:
          'Brute force is O(n²) time and O(n) extra space. Merge Sort and Fenwick + compression are O(n log n) time and O(n) extra space.',
        explanation:
          'Use brute force to verify tiny arrays; use an optimized method as n grows. All three must agree.',
      },
    ],
    constraints: [
      '0 ≤ arr.length ≤ 10^5 for the O(n log n) methods',
      'Values are safe integers when using JavaScript number',
      'Do not mutate the input array',
      'Equal values must not contribute to any count',
      'Negative values are allowed',
    ],
    hints: [
      'Brute force: for each i, scan j > i and count arr[j] < arr[i].',
      'Merge Sort: keep original indices; when taking a left value, add how many right-half values already moved.',
      'Fenwick: compress → walk right to left → query prefixSum(rank − 1) → store → update.',
      'Cross-check all three approaches on small arrays.',
    ],
    approach: [
      'Start from the definition: for each index, count strictly smaller later values.',
      'For O(n log n), either extend Merge Sort with indexed values or maintain a Fenwick frequency tree over ranks.',
      'Keep merges stable on equals and Fenwick queries strictly smaller so duplicates never count.',
      'Work on copies / immutable snapshots so the original input is unchanged.',
    ],
    complexity: {
      time: 'O(n log n) optimized · O(n²) brute force',
      space: 'O(n)',
      notes: [
        'Compression for Fenwick is O(n log n). Each query/update is O(log n).',
        'The result array itself uses O(n) space on every approach.',
      ],
    },
    solutions: {
      python: `def count_smaller(arr):
    n = len(arr)
    items = [(arr[i], i) for i in range(n)]
    result = [0] * n

    def merge(lo, mid, hi):
        buf = []
        left, right, moved = lo, mid + 1, 0
        while left <= mid and right <= hi:
            if items[right][0] < items[left][0]:
                buf.append(items[right])
                right += 1
                moved += 1
            else:
                result[items[left][1]] += moved
                buf.append(items[left])
                left += 1
        while left <= mid:
            result[items[left][1]] += moved
            buf.append(items[left])
            left += 1
        while right <= hi:
            buf.append(items[right])
            right += 1
        items[lo:hi + 1] = buf

    def sort_and_count(lo, hi):
        if lo >= hi:
            return
        mid = (lo + hi) // 2
        sort_and_count(lo, mid)
        sort_and_count(mid + 1, hi)
        merge(lo, mid, hi)

    sort_and_count(0, n - 1)
    return result`,
      javascript: `function countSmaller(arr) {
  const items = arr.map((value, index) => ({ value, index }));
  const result = new Array(arr.length).fill(0);

  function merge(lo, mid, hi) {
    const buf = [];
    let left = lo, right = mid + 1, moved = 0;
    while (left <= mid && right <= hi) {
      if (items[right].value < items[left].value) {
        buf.push(items[right++]);
        moved++;
      } else {
        result[items[left].index] += moved;
        buf.push(items[left++]);
      }
    }
    while (left <= mid) {
      result[items[left].index] += moved;
      buf.push(items[left++]);
    }
    while (right <= hi) buf.push(items[right++]);
    for (let i = 0; i < buf.length; i++) items[lo + i] = buf[i];
  }

  function sortAndCount(lo, hi) {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    sortAndCount(lo, mid);
    sortAndCount(mid + 1, hi);
    merge(lo, mid, hi);
  }

  sortAndCount(0, arr.length - 1);
  return result;
}`,
      typescript: `function countSmaller(arr: readonly number[]): number[] {
  const items = arr.map((value, index) => ({ value, index }))
  const result = new Array<number>(arr.length).fill(0)

  function merge(lo: number, mid: number, hi: number): void {
    const buf: { value: number; index: number }[] = []
    let left = lo
    let right = mid + 1
    let moved = 0
    while (left <= mid && right <= hi) {
      if (items[right]!.value < items[left]!.value) {
        buf.push(items[right]!)
        right += 1
        moved += 1
      } else {
        result[items[left]!.index] += moved
        buf.push(items[left]!)
        left += 1
      }
    }
    while (left <= mid) {
      result[items[left]!.index] += moved
      buf.push(items[left]!)
      left += 1
    }
    while (right <= hi) {
      buf.push(items[right]!)
      right += 1
    }
    for (let i = 0; i < buf.length; i += 1) items[lo + i] = buf[i]!
  }

  function sortAndCount(lo: number, hi: number): void {
    if (lo >= hi) return
    const mid = (lo + hi) >> 1
    sortAndCount(lo, mid)
    sortAndCount(mid + 1, hi)
    merge(lo, mid, hi)
  }

  sortAndCount(0, arr.length - 1)
  return result
}`,
    },
    relatedLessonSlug: 'count-smaller-elements',
    relatedLessonHref: '/learn/count-smaller-elements',
    tags: [
      'count-smaller-elements',
      'inversion-count',
      'merge-sort',
      'fenwick-tree',
      'coordinate-compression',
    ],
  },
  {
    id: 'practice-kth-smallest-element',
    slug: 'kth-smallest-element',
    title: 'Kth Smallest Element',
    difficulty: 'Intermediate',
    category: 'Sorting',
    description:
      'Given an integer array and a one-based rank k, return the kth smallest value by sorted position, including duplicates. Do not mutate the input. You may sort a copy, use Quickselect, a heap, or frequency counting. Validate that k is between 1 and the array length.',
    examples: [
      {
        input: 'arr = [7, 10, 4, 3, 20, 15], k = 3',
        output: '7',
        explanation:
          'Sorted: [3, 4, 7, 10, 15, 20]. The 3rd smallest value is 7.',
      },
      {
        input: 'arr = [7, 10, 4, 3, 20, 15], find the 2nd largest',
        output: '15',
        explanation:
          'The 2nd largest is at sorted index n − 2 = 4, which holds 15.',
      },
      {
        input: 'arr = [2, 2, 5, 8], k = 2 and k = 3',
        output: '2, then 5',
        explanation:
          'Duplicates occupy consecutive ranks. The 2nd smallest is 2; the 3rd smallest is 5.',
      },
      {
        input:
          'Trace Quickselect on [7, 10, 4, 3, 20, 15] with last-element pivot 15. Where does the pivot land?',
        output: 'index 4, array [7, 10, 4, 3, 15, 20]',
        explanation:
          'Every value except 20 is ≤ 15, so Lomuto places 15 at index 4. For the 3rd smallest, continue in [0..3].',
      },
      {
        input: 'For n = 6 and k = 3, what are the target indices for kth smallest and kth largest?',
        output: '2 and 3',
        explanation:
          'Kth smallest uses k − 1. Kth largest uses n − k. Rank is one-based; index is zero-based.',
      },
      {
        input:
          'When is a bounded heap of size k a better choice than Quickselect?',
        output:
          'When values arrive as a stream or extra memory must stay O(k).',
        explanation:
          'Quickselect is average O(n) on an in-memory array. A bounded heap is O(n log k) time and O(k) space, and it works online.',
      },
      {
        input: 'Why is Quickselect O(n) on average but O(n²) in the worst case?',
        output:
          'Balanced pivots shrink the range geometrically; poor pivots discard only one element each time.',
        explanation:
          'Average work n + n/2 + n/4 + … is O(n). Worst-case work n + (n−1) + … is O(n²).',
      },
      {
        input: 'arr = [4, 1, 4, 2, 1, 4], k = 4, kth smallest by frequency',
        output: '4',
        explanation:
          'Frequencies 1→2, 2→1, 4→3. Cumulative counts 2, 3, 6. Rank 4 lands on 4.',
      },
    ],
    constraints: [
      '1 ≤ arr.length ≤ 10^5 for the efficient methods',
      '1 ≤ k ≤ arr.length',
      'Values are integers and may be negative or duplicated',
      'Do not mutate the input array',
      'Select by sorted position, including duplicates',
    ],
    hints: [
      'Sort a copy and read index k − 1.',
      'Quickselect: partition, then keep only the side that still contains index k − 1.',
      'A max-heap of size k stores the k smallest values; its root is the kth smallest.',
      'Frequency: accumulate counts in ascending value order until the total reaches k.',
    ],
    approach: [
      'Validate k, then convert the one-based rank into a zero-based sorted index.',
      'For a simple solution, copy and sort, then return the value at that index.',
      'For average linear time, run iterative Quickselect on a copy.',
      'For streaming or O(k) memory, maintain a bounded heap of size k.',
      'If the integer range is modest, count frequencies and scan until the cumulative count reaches k.',
    ],
    complexity: {
      time: 'O(n) average Quickselect · O(n log n) sorting · O(n log k) bounded heap',
      space: 'O(n) copy · O(k) bounded heap · O(u) frequency map',
      notes: [
        'Quickselect worst case is O(n²) with a consistently poor pivot.',
        'Frequency arrays are O(n + R) only when the value range R is modest.',
      ],
    },
    solutions: {
      python: `def kth_smallest(arr, k):
    if k < 1 or k > len(arr):
        raise ValueError("k out of range")
    a = list(arr)
    target = k - 1
    low, high = 0, len(a) - 1

    def partition(lo, hi):
        pivot = a[hi]
        i = lo - 1
        for j in range(lo, hi):
            if a[j] <= pivot:
                i += 1
                a[i], a[j] = a[j], a[i]
        a[i + 1], a[hi] = a[hi], a[i + 1]
        return i + 1

    while low < high:
        p = partition(low, high)
        if p == target:
            return a[p]
        if p < target:
            low = p + 1
        else:
            high = p - 1
    return a[low]`,
      javascript: `function kthSmallest(arr, k) {
  if (k < 1 || k > arr.length) throw new Error('k out of range');
  const a = [...arr];
  const target = k - 1;
  let low = 0, high = a.length - 1;

  function partition(lo, hi) {
    const pivot = a[hi];
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      if (a[j] <= pivot) {
        i++;
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
    [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
    return i + 1;
  }

  while (low < high) {
    const p = partition(low, high);
    if (p === target) return a[p];
    if (p < target) low = p + 1;
    else high = p - 1;
  }
  return a[low];
}`,
      typescript: `function kthSmallest(arr: readonly number[], k: number): number {
  if (k < 1 || k > arr.length) throw new Error('k out of range')
  const a = [...arr]
  const target = k - 1
  let low = 0
  let high = a.length - 1

  function partition(lo: number, hi: number): number {
    const pivot = a[hi]!
    let i = lo - 1
    for (let j = lo; j < hi; j += 1) {
      if (a[j]! <= pivot) {
        i += 1
        ;[a[i], a[j]] = [a[j]!, a[i]!]
      }
    }
    ;[a[i + 1], a[hi]] = [a[hi]!, a[i + 1]!]
    return i + 1
  }

  while (low < high) {
    const p = partition(low, high)
    if (p === target) return a[p]!
    if (p < target) low = p + 1
    else high = p - 1
  }
  return a[low]!
}`,
    },
    relatedLessonSlug: 'order-statistics',
    relatedLessonHref: '/learn/order-statistics',
    tags: [
      'order-statistics',
      'quickselect',
      'heap',
      'kth-smallest',
      'selection',
    ],
  },
  {
    id: 'practice-quickselect-partition-strategies',
    slug: 'quickselect-partition-strategies',
    title: 'Quickselect Partition Strategies',
    difficulty: 'Intermediate',
    category: 'Sorting',
    description:
      'Select the kth smallest value with Quickselect. You may use Lomuto, Hoare, or three-way partitioning, and you may randomize the pivot. Do not mutate the input. The returned value must match selection by sorted position, including duplicates. Trace the partition contract carefully: Hoare returns a boundary, not necessarily the pivot’s final index.',
    examples: [
      {
        input:
          'Trace a Lomuto partition of [7, 10, 4, 3, 20, 15] with last-element pivot 15.',
        output: 'index 4, array [7, 10, 4, 3, 15, 20]',
        explanation:
          'Every value except 20 is ≤ 15, so Lomuto places 15 at index 4. Values left of 4 are ≤ 15.',
      },
      {
        input:
          'Trace a Hoare partition of [7, 10, 4, 3, 20, 15] with first-element pivot 7.',
        output: 'boundary 1, array [3, 4, 10, 7, 20, 15]',
        explanation:
          'After the pointers cross, index 1 holds 4. The pivot 7 sits at index 3, so the returned boundary is not the pivot’s final position.',
      },
      {
        input:
          'Identify the three regions after partitioning [5, 5, 2, 5, 8, 5, 5, 1] around pivot 5.',
        output: 'less: 1 and 2 · equal: five 5s · greater: 8',
        explanation:
          'Three-way partitioning groups values < 5, = 5, and > 5. Exact order inside the outer groups can vary.',
      },
      {
        input: 'arr = [7, 10, 4, 3, 20, 15], k = 3, kth smallest',
        output: '7',
        explanation:
          'Target index is 2. Sorted order is [3, 4, 7, 10, 15, 20], so the 3rd smallest value is 7.',
      },
      {
        input:
          'Why is Hoare’s returned boundary not necessarily the pivot’s final position?',
        output:
          'Hoare only guarantees a split: left values ≤ pivot and right values ≥ pivot.',
        explanation:
          'The pivot may remain anywhere that still satisfies those inequalities. Lomuto is the scheme that places the pivot in its final partition index.',
      },
      {
        input: 'arr = [5, 5, 2, 5, 8, 5, 5, 1], k = 4, kth smallest',
        output: '5',
        explanation:
          'Sorted: [1, 2, 5, 5, 5, 5, 5, 8]. The 4th smallest is 5. Three-way partitioning around 5 returns immediately because target index 3 sits in the equal region.',
      },
      {
        input:
          'Compare deterministic last-element pivots with randomized pivots.',
        output:
          'Last-element pivots can be O(n²) on sorted input; random pivots are O(n) expected and still O(n²) worst.',
        explanation:
          'A consistently poor pivot discards only one element per partition. Random choice makes that streak unlikely without forbidding it.',
      },
      {
        input:
          'After the Lomuto trace, pivot index 4 and target index 2, what is the remaining search interval? After the Hoare trace, boundary 1 and target index 2?',
        output: 'Lomuto: [0..3]. Hoare: [2..5].',
        explanation:
          'Lomuto excludes the placed pivot. Hoare keeps the boundary on the left side when the target is ≤ the boundary, and otherwise searches to the right of the boundary.',
      },
    ],
    constraints: [
      '1 ≤ arr.length ≤ 10^5 for the efficient methods',
      '1 ≤ k ≤ arr.length',
      'Values are integers and may be negative or duplicated',
      'Do not mutate the input array',
      'Select by sorted position, including duplicates',
    ],
    hints: [
      'Copy the array, convert rank k to target index k − 1, then partition.',
      'Lomuto: if the pivot index equals the target, return it; otherwise search the side that still contains the target.',
      'Hoare: if the target is ≤ the boundary, keep [low..boundary]; otherwise keep [boundary+1..high].',
      'Three-way: if the target is inside the equal region, return the pivot value.',
    ],
    approach: [
      'Validate k and copy the input.',
      'Choose a partition scheme and a pivot strategy.',
      'Partition the current interval and narrow it with that scheme’s contract.',
      'Stop when the remaining interval holds only the target rank, or when three-way grouping already covers the target.',
    ],
    complexity: {
      time: 'O(n) average · O(n²) worst, including randomized pivots',
      space: 'O(n) copy · O(1) auxiliary for the iterative scan',
      notes: [
        'Randomized pivots improve expected performance; they do not guarantee linear worst-case time.',
        'Three-way partitioning is especially useful on duplicate-heavy input.',
      ],
    },
    solutions: {
      python: `def kth_smallest(arr, k):
    if k < 1 or k > len(arr):
        raise ValueError("k out of range")
    a = list(arr)
    target = k - 1
    low, high = 0, len(a) - 1

    def partition(lo, hi):
        pivot = a[hi]
        i = lo - 1
        for j in range(lo, hi):
            if a[j] <= pivot:
                i += 1
                a[i], a[j] = a[j], a[i]
        a[i + 1], a[hi] = a[hi], a[i + 1]
        return i + 1

    while low < high:
        p = partition(low, high)
        if p == target:
            return a[p]
        if p < target:
            low = p + 1
        else:
            high = p - 1
    return a[low]`,
      javascript: `function kthSmallest(arr, k) {
  if (k < 1 || k > arr.length) throw new Error('k out of range');
  const a = [...arr];
  const target = k - 1;
  let low = 0, high = a.length - 1;

  function partition(lo, hi) {
    const pivot = a[hi];
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      if (a[j] <= pivot) {
        i++;
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
    [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
    return i + 1;
  }

  while (low < high) {
    const p = partition(low, high);
    if (p === target) return a[p];
    if (p < target) low = p + 1;
    else high = p - 1;
  }
  return a[low];
}`,
      typescript: `function kthSmallest(arr: readonly number[], k: number): number {
  if (k < 1 || k > arr.length) throw new Error('k out of range')
  const a = [...arr]
  const target = k - 1
  let low = 0
  let high = a.length - 1

  function partition(lo: number, hi: number): number {
    const pivot = a[hi]!
    let i = lo - 1
    for (let j = lo; j < hi; j += 1) {
      if (a[j]! <= pivot) {
        i += 1
        ;[a[i], a[j]] = [a[j]!, a[i]!]
      }
    }
    ;[a[i + 1], a[hi]] = [a[hi]!, a[i + 1]!]
    return i + 1
  }

  while (low < high) {
    const p = partition(low, high)
    if (p === target) return a[p]!
    if (p < target) low = p + 1
    else high = p - 1
  }
  return a[low]!
}`,
    },
    relatedLessonSlug: 'quickselect-deep-dive',
    relatedLessonHref: '/learn/quickselect-deep-dive',
    tags: [
      'quickselect',
      'partition',
      'lomuto',
      'hoare',
      'three-way',
      'randomized',
    ],
  },
  {
    id: 'practice-median-of-two-sorted-arrays',
    slug: 'median-of-two-sorted-arrays',
    title: 'Median of Two Sorted Arrays',
    difficulty: 'Advanced',
    category: 'Searching',
    description:
      'Given two arrays that are already sorted in non-decreasing order, return the median of their combined sorted values. If the combined length is odd, return the middle element. If it is even, return the average of the two middle elements. Either array may be empty, but not both. Do not mutate the inputs. You may use brute force, a two-pointer merge, or binary-search partition.',
    examples: [
      {
        input: 'A = [1, 3], B = [2]',
        output: '2',
        explanation: 'Combined sorted array: [1, 2, 3]. The middle value is 2.',
      },
      {
        input: 'A = [1, 2], B = [3, 4]',
        output: '2.5',
        explanation:
          'Combined sorted array: [1, 2, 3, 4]. The median is (2 + 3) / 2 = 2.5.',
      },
      {
        input: 'A = [], B = [1, 2, 3]',
        output: '2',
        explanation:
          'One empty array is allowed. The median is the median of the remaining values.',
      },
      {
        input: 'A = [1, 2, 2], B = [2, 3]',
        output: '2',
        explanation:
          'Duplicates occupy consecutive ranks. Combined: [1, 2, 2, 2, 3].',
      },
      {
        input:
          'Trace a binary-search partition of A = [1, 3] and B = [2]. What is half, and what are the four boundary values for a valid cut?',
        output: 'half = 2; a valid cut can use leftA=1, rightA=3, leftB=2, rightB=+∞',
        explanation:
          'm+n = 3, so half = floor((3+1)/2) = 2. With i = 1 and j = 1 the partition is valid and the odd median is max(1, 2) = 2.',
      },
      {
        input:
          'A partition has leftA > rightB. Which way should the binary search move?',
        output: 'Move left: set hi = i − 1',
        explanation:
          'leftA is too large, so the cut in the searched array is too far right.',
      },
      {
        input: 'Why must binary search run on the smaller array?',
        output:
          'j = half − i stays inside the larger array only when i ranges over the smaller length.',
        explanation:
          'If i searched the larger array, j could become negative or exceed the smaller array length.',
      },
      {
        input: 'A = [1, 3], B = [2], i = 1, j = 1. What are leftA, rightA, leftB, and rightB?',
        output: '1, 3, 2, +∞',
        explanation:
          'leftA is A[0], rightA is A[1], leftB is B[0], and B has no value after the cut so rightB is +∞.',
      },
      {
        input: 'Why does the left partition use Math.floor((m+n+1)/2)?',
        output:
          'The +1 puts the extra middle value on the left when the total length is odd.',
        explanation:
          'Then an odd median is simply max(leftA, leftB), without a separate odd/even index formula.',
      },
    ],
    constraints: [
      '0 ≤ m, n ≤ 10^5 for the efficient methods',
      'm + n ≥ 1',
      'A and B are sorted in non-decreasing order',
      'Values are finite numbers and may be negative or duplicated',
      'Do not mutate either input array',
    ],
    hints: [
      'Confirm both arrays are sorted, then decide whether the combined length is odd or even.',
      'A merge can stop after the middle rank or ranks.',
      'For the optimal method, binary-search a cut in the smaller array and check leftA ≤ rightB and leftB ≤ rightA.',
    ],
    approach: [
      'Validate that both arrays are sorted and that they are not both empty.',
      'Optionally concatenate and sort, or merge with two pointers through the middle ranks.',
      'For O(log(min(m, n))) time, binary-search the smaller array for a valid partition.',
      'Read the median from the partition boundaries, using real division when the total length is even.',
    ],
    complexity: {
      time: 'O(log(min(m, n))) with binary-search partition',
      space: 'O(1) auxiliary for the partition search',
      notes: [
        'Brute force is O((m+n) log(m+n)) time and O(m+n) extra space.',
        'Merge is O(m+n) time. Partial merge can use O(1) extra space.',
      ],
    },
    solutions: {
      python: `def find_median_sorted_arrays(a, b):
    if not a and not b:
        raise ValueError("Both arrays are empty")
    if len(a) > len(b):
        a, b = b, a
    m, n = len(a), len(b)
    half = (m + n + 1) // 2
    lo, hi = 0, m
    while lo <= hi:
        i = lo + (hi - lo) // 2
        j = half - i
        left_a = float("-inf") if i == 0 else a[i - 1]
        right_a = float("inf") if i == m else a[i]
        left_b = float("-inf") if j == 0 else b[j - 1]
        right_b = float("inf") if j == n else b[j]
        if left_a <= right_b and left_b <= right_a:
            if (m + n) % 2 == 1:
                return max(left_a, left_b)
            return (max(left_a, left_b) + min(right_a, right_b)) / 2
        if left_a > right_b:
            hi = i - 1
        else:
            lo = i + 1
    raise ValueError("No valid partition")`,
      javascript: `function findMedianSortedArrays(a, b) {
  if (a.length === 0 && b.length === 0) {
    throw new Error('Both arrays are empty');
  }
  if (a.length > b.length) return findMedianSortedArrays(b, a);
  const m = a.length, n = b.length;
  const half = Math.floor((m + n + 1) / 2);
  let lo = 0, hi = m;
  while (lo <= hi) {
    const i = lo + Math.floor((hi - lo) / 2);
    const j = half - i;
    const leftA = i === 0 ? -Infinity : a[i - 1];
    const rightA = i === m ? Infinity : a[i];
    const leftB = j === 0 ? -Infinity : b[j - 1];
    const rightB = j === n ? Infinity : b[j];
    if (leftA <= rightB && leftB <= rightA) {
      if ((m + n) % 2 === 1) return Math.max(leftA, leftB);
      return (Math.max(leftA, leftB) + Math.min(rightA, rightB)) / 2;
    }
    if (leftA > rightB) hi = i - 1;
    else lo = i + 1;
  }
  throw new Error('No valid partition');
}`,
      typescript: `function findMedianSortedArrays(
  a: readonly number[],
  b: readonly number[],
): number {
  if (a.length === 0 && b.length === 0) {
    throw new Error('Both arrays are empty')
  }
  if (a.length > b.length) return findMedianSortedArrays(b, a)
  const m = a.length
  const n = b.length
  const half = Math.floor((m + n + 1) / 2)
  let lo = 0
  let hi = m
  while (lo <= hi) {
    const i = lo + Math.floor((hi - lo) / 2)
    const j = half - i
    const leftA = i === 0 ? Number.NEGATIVE_INFINITY : a[i - 1]!
    const rightA = i === m ? Number.POSITIVE_INFINITY : a[i]!
    const leftB = j === 0 ? Number.NEGATIVE_INFINITY : b[j - 1]!
    const rightB = j === n ? Number.POSITIVE_INFINITY : b[j]!
    if (leftA <= rightB && leftB <= rightA) {
      if ((m + n) % 2 === 1) return Math.max(leftA, leftB)
      return (Math.max(leftA, leftB) + Math.min(rightA, rightB)) / 2
    }
    if (leftA > rightB) hi = i - 1
    else lo = i + 1
  }
  throw new Error('No valid partition')
}`,
    },
    relatedLessonSlug: 'median-of-two-sorted-arrays',
    relatedLessonHref: '/learn/median-of-two-sorted-arrays',
    tags: [
      'median',
      'binary-search',
      'sorted-arrays',
      'partition',
      'merge',
    ],
  },
  {
    id: 'practice-minimum-eating-speed',
    slug: 'minimum-eating-speed',
    title: 'Minimum Eating Speed',
    difficulty: 'Intermediate',
    category: 'Searching',
    description:
      'A worker must finish several piles within a given number of hours. Each hour the worker chooses one pile and eats up to k items from it. Return the minimum integer speed k that finishes every pile on time. Do not mutate the input. Use binary search on the answer range, with a monotonic feasibility check.',
    examples: [
      {
        input: 'piles = [3, 6, 7, 11], hours = 8',
        output: '4',
        explanation:
          'At speed 4 the hours are 1+2+2+3 = 8. Speed 3 needs 10 hours.',
      },
      {
        input: 'piles = [30, 11, 23, 4, 20], hours = 5',
        output: '30',
        explanation:
          'There is one hour per pile, so the speed must be at least the largest pile.',
      },
      {
        input: 'piles = [30, 11, 23, 4, 20], hours = 6',
        output: '23',
        explanation:
          'One extra hour lets the worker split the largest pile. Speed 23 finishes in 6 hours.',
      },
      {
        input: 'What is the monotonic feasibility pattern for this problem?',
        output: 'false … false true … true; the first true speed is the answer',
        explanation:
          'A faster speed never needs more hours, so once a speed works every larger speed also works.',
      },
      {
        input: 'What are the correct lower and upper bounds for piles [3, 6, 7, 11]?',
        output: 'low = 1, high = 11',
        explanation:
          'The slowest positive speed is 1. The fastest useful speed is the largest pile.',
      },
      {
        input:
          'Trace minimum-feasible search on [3, 6, 7, 11] with 8 hours. What is the first midpoint, and is it feasible?',
        output: 'mid = 6, feasible',
        explanation:
          'Range [1, 11], lower midpoint 6. Speed 6 finishes in 6 hours, so high becomes 6.',
      },
      {
        input:
          'Why is the upper midpoint required in a maximum-feasible search?',
        output:
          'With two remaining values, a lower midpoint equals low and low = mid would not advance.',
        explanation:
          'The upper midpoint is high when only two candidates remain, so a feasible update still moves.',
      },
      {
        input:
          'Is can(x) true only at x = 3 and again for x ≥ 11 a valid binary-search feasibility function?',
        output: 'No. The labels are not monotonic.',
        explanation:
          'Binary search may discard the isolated feasible value 3 if it keeps only one side of a midpoint.',
      },
      {
        input:
          'Design can(rate) for the smallest daily rate that finishes jobs work[i] in d days.',
        output: 'sum(ceil(work[i] / rate)) ≤ d',
        explanation:
          'Each job needs ceil(work[i] / rate) days at that rate. The check is monotonic in rate.',
      },
      {
        input: 'piles = [12], hours = 4',
        output: '3',
        explanation: 'ceil(12 / 3) = 4, and speed 2 needs 6 hours.',
      },
    ],
    constraints: [
      '1 ≤ piles.length ≤ 10^4 for the efficient method',
      'piles.length ≤ hours',
      '1 ≤ piles[i] ≤ 10^9',
      'Do not mutate the piles array',
      'Return the minimum integer eating speed',
    ],
    hints: [
      'The answer is a speed, not an index in the piles array.',
      'Search speeds from 1 to the largest pile.',
      'For a candidate speed k, add ceil(pile / k) over every pile and compare with the hour limit.',
    ],
    approach: [
      'Reject impossible inputs, such as fewer hours than piles.',
      'Set low = 1 and high = max(piles).',
      'Binary-search the first speed whose required hours do not exceed the limit.',
      'Use integer ceiling division so large piles stay exact.',
    ],
    complexity: {
      time: 'O(n log M), where M is the largest pile',
      space: 'O(1) extra space',
      notes: [
        'Each feasibility check scans every pile: O(n).',
        'Binary search needs O(log M) checks.',
      ],
    },
    solutions: {
      python: `def min_eating_speed(piles, hours):
    def can(speed):
        return sum((pile + speed - 1) // speed for pile in piles) <= hours

    low, high = 1, max(piles)
    while low < high:
        mid = low + (high - low) // 2
        if can(mid):
            high = mid
        else:
            low = mid + 1
    return low`,
      javascript: `function minEatingSpeed(piles, hours) {
  const can = (speed) =>
    piles.reduce((sum, pile) => sum + Math.floor((pile + speed - 1) / speed), 0) <= hours;
  let low = 1;
  let high = Math.max(...piles);
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (can(mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}`,
      typescript: `function minEatingSpeed(piles: readonly number[], hours: number): number {
  const can = (speed: number) =>
    piles.reduce(
      (sum, pile) => sum + Math.floor((pile + speed - 1) / speed),
      0,
    ) <= hours
  let low = 1
  let high = Math.max(...piles)
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (can(mid)) high = mid
    else low = mid + 1
  }
  return low
}`,
    },
    relatedLessonSlug: 'binary-search-on-answer',
    relatedLessonHref: '/learn/binary-search-on-answer',
    tags: [
      'binary-search',
      'binary-search-on-answer',
      'feasibility',
      'monotonic',
    ],
  },
  {
    id: 'practice-aggressive-cows',
    slug: 'aggressive-cows',
    title: 'Aggressive Cows',
    difficulty: 'Intermediate',
    category: 'Searching',
    description:
      'Given stall positions and k, place exactly k objects in distinct stalls so that the smallest pairwise distance is as large as possible. Return that maximum minimum distance. Do not mutate the input. Sort a copy, test a candidate distance with greedy placement, and binary-search the last feasible distance.',
    examples: [
      {
        input: 'positions = [1, 2, 4, 8, 9], k = 3',
        output: '3',
        explanation:
          'Placement [1, 4, 8] has minimum gap 3. Distance 4 cannot place three objects.',
      },
      {
        input: 'positions = [1, 2, 8, 12, 17], k = 3',
        output: '7',
        explanation:
          'Placement [1, 8, 17] has gaps 7 and 9. Distance 8 is infeasible.',
      },
      {
        input: 'positions = [1, 1, 4, 8], k = 3',
        output: '3',
        explanation:
          'The duplicate stall at 1 cannot be used for a positive distance. Placement [1, 4, 8] still works.',
      },
      {
        input: 'positions = [-10, -5, 0, 6], k = 3',
        output: '6',
        explanation:
          'Placement [-10, 0, 6] has minimum gap 6. Negative coordinates do not change the greedy rule.',
      },
      {
        input:
          'Trace greedy placement on [1, 2, 4, 8, 9] for candidate distance 3 and k = 3. Which stalls are chosen?',
        output: '[1, 4, 8]',
        explanation:
          'Place 1, skip 2, accept 4 because the gap is 3, then accept 8 because the gap is 4.',
      },
      {
        input:
          'Is candidate distance 4 feasible for positions [1, 2, 4, 8, 9] and k = 3?',
        output: 'false',
        explanation:
          'Greedy placement can take only 1 and 8. Stall 9 is only 1 away from 8.',
      },
      {
        input: 'Why does earliest-valid greedy placement work?',
        output:
          'Each object takes the leftmost stall that meets the distance, leaving the longest remaining suffix.',
        explanation:
          'A later stall would only reduce the room left for the objects still to place.',
      },
      {
        input:
          'If candidate distance mid is feasible, how should a maximum-feasible search update the bounds?',
        output: 'low = mid',
        explanation:
          'A feasible mid may be the last true value, so the search tries larger distances.',
      },
      {
        input: 'Why is the feasibility condition “at least k” rather than “exactly k”?',
        output:
          'The greedy scan returns the maximum number of objects that fit; extras can be discarded.',
        explanation:
          'If more than k objects fit, any k of those stalls still satisfy the distance.',
      },
      {
        input: 'positions = [4, 4, 4], k = 2',
        output: '0',
        explanation:
          'The only possible gap between two identical coordinates is 0.',
      },
    ],
    constraints: [
      '1 ≤ positions.length ≤ 10^5 for the efficient method',
      '1 ≤ k ≤ positions.length',
      'positions[i] is a safe integer and may be negative',
      'Duplicate coordinates are allowed',
      'Do not mutate the positions array',
      'Return the maximum minimum distance',
    ],
    hints: [
      'The answer is a distance, not a stall index.',
      'Sort a copy of the positions before placing objects.',
      'For a candidate distance d, place each next object at the earliest stall that is at least d away from the previous placement.',
      'Binary-search the last feasible distance with an upper midpoint.',
    ],
    approach: [
      'Reject empty positions and impossible k values.',
      'If k = 1, return 0 because there is no pair.',
      'Sort a copy of the stalls.',
      'Search distances from 0 to max − min. If the midpoint is feasible, keep it and search larger values.',
      'A candidate is feasible when the greedy scan places at least k objects.',
    ],
    complexity: {
      time: 'O(n log n + n log D), where D is the coordinate range',
      space: 'O(n) for the sorted copy',
      notes: [
        'Sorting costs O(n log n).',
        'Each feasibility check scans the stalls once: O(n).',
        'Binary search needs O(log D) checks.',
      ],
    },
    solutions: {
      python: `def can_place_with_distance(positions, k, distance):
    stalls = sorted(positions)
    placed, last = 1, stalls[0]
    for position in stalls[1:]:
        if placed == k:
            break
        if position - last >= distance:
            placed += 1
            last = position
    return placed >= k

def aggressive_cows(positions, k):
    if k == 1:
        return 0
    stalls = sorted(positions)
    low, high = 0, stalls[-1] - stalls[0]
    while low < high:
        mid = low + (high - low + 1) // 2
        if can_place_with_distance(stalls, k, mid):
            low = mid
        else:
            high = mid - 1
    return low`,
      javascript: `function canPlaceWithDistance(positions, k, distance) {
  const stalls = [...positions].sort((a, b) => a - b);
  let placed = 1;
  let last = stalls[0];
  for (let i = 1; i < stalls.length; i += 1) {
    if (placed === k) break;
    if (stalls[i] - last >= distance) {
      placed += 1;
      last = stalls[i];
    }
  }
  return placed >= k;
}

function aggressiveCows(positions, k) {
  if (k === 1) return 0;
  const stalls = [...positions].sort((a, b) => a - b);
  let low = 0;
  let high = stalls[stalls.length - 1] - stalls[0];
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2);
    if (canPlaceWithDistance(stalls, k, mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}`,
      typescript: `function canPlaceWithDistance(
  positions: readonly number[],
  k: number,
  distance: number,
): boolean {
  const stalls = [...positions].sort((left, right) => left - right)
  let placed = 1
  let last = stalls[0]!
  for (let i = 1; i < stalls.length; i += 1) {
    if (placed === k) break
    if (stalls[i]! - last >= distance) {
      placed += 1
      last = stalls[i]!
    }
  }
  return placed >= k
}

function aggressiveCows(positions: readonly number[], k: number): number {
  if (k === 1) return 0
  const stalls = [...positions].sort((left, right) => left - right)
  let low = 0
  let high = stalls[stalls.length - 1]! - stalls[0]!
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2)
    if (canPlaceWithDistance(stalls, k, mid)) low = mid
    else high = mid - 1
  }
  return low
}`,
    },
    relatedLessonSlug: 'aggressive-cows',
    relatedLessonHref: '/learn/aggressive-cows',
    tags: [
      'binary-search',
      'binary-search-on-answer',
      'greedy',
      'aggressive-cows',
      'maximum-feasible',
    ],
  },
  {
    id: 'practice-book-allocation',
    slug: 'book-allocation',
    title: 'Book Allocation',
    difficulty: 'Intermediate',
    category: 'Searching',
    description:
      'Given page counts and k students, allocate every book in original contiguous order so each student receives at least one book. Minimize the maximum pages assigned to any student. Do not mutate the input. Test a candidate limit with greedy packing, then binary-search the first feasible limit.',
    examples: [
      {
        input: 'pages = [12, 34, 67, 90], k = 2',
        output: '113',
        explanation:
          'Allocation [12, 34, 67] and [90] has maximum 113. Limit 112 needs three students.',
      },
      {
        input: 'pages = [10, 20, 30, 40], k = 2',
        output: '60',
        explanation:
          'Allocation [10, 20, 30] and [40] has maximum 60. Other contiguous splits leave a larger maximum.',
      },
      {
        input: 'pages = [12, 34, 67, 90], k = 1',
        output: '203',
        explanation:
          'One student receives every book, so the maximum workload is the total sum.',
      },
      {
        input: 'pages = [12, 34, 67, 90], k = 4',
        output: '90',
        explanation:
          'Each student receives one book, so the answer is the largest single book.',
      },
      {
        input:
          'Trace greedy allocation on [12, 34, 67, 90] for candidate limit 113 and k = 2.',
        output: '[12, 34, 67] | [90]',
        explanation:
          'Student 1 takes 12, 34, and 67. Book 90 would overflow 113, so it starts student 2.',
      },
      {
        input:
          'What are the lower and upper bounds for pages [12, 34, 67, 90]?',
        output: '90 203',
        explanation: 'The thickest book is 90. The total sum is 203.',
      },
      {
        input: 'Why is at most k groups sufficient in the greedy check?',
        output:
          'A feasible packing into fewer than k groups can be split into exactly k non-empty groups without increasing the maximum sum.',
        explanation:
          'With k ≤ n and non-negative pages, extra students can take a book from a longer group.',
      },
      {
        input:
          'What is the first infeasible candidate below 113 for pages [12, 34, 67, 90] and k = 2?',
        output: '112',
        explanation:
          'Limit 112 cannot keep 12, 34, and 67 together, and the remaining books then need a third student.',
      },
      {
        input:
          'How does Book Allocation compare with Split Array Largest Sum?',
        output:
          'Both minimize the largest contiguous group sum after splitting a non-negative array into k parts.',
        explanation:
          'The search bounds and greedy feasibility check are the same; only the story changes.',
      },
    ],
    constraints: [
      '1 ≤ pages.length ≤ 10^5 for the efficient method',
      '1 ≤ k ≤ pages.length',
      'pages[i] is a non-negative safe integer',
      'Books stay in original order',
      'Do not mutate the pages array',
      'Return the minimum maximum pages assigned to any student',
    ],
    hints: [
      'The answer is a page limit, not a book index.',
      'The lower bound is the thickest book. The upper bound is the total sum.',
      'For a candidate limit, keep giving books to the current student until the next book would overflow.',
      'Binary-search the first feasible limit with a lower midpoint. Feasibility needs at most k groups.',
    ],
    approach: [
      'Reject an empty array and impossible k values.',
      'Search page limits from max(pages) to sum(pages).',
      'If the midpoint is feasible, keep it and search smaller values.',
      'A candidate is feasible when greedy packing needs at most k students.',
    ],
    complexity: {
      time: 'O(n log S), where S is the sum of pages',
      space: 'O(1) auxiliary space',
      notes: [
        'Each feasibility check scans the books once: O(n).',
        'Binary search needs O(log S) checks.',
      ],
    },
    solutions: {
      python: `def can_allocate_books(pages, students, max_pages):
    used = 1
    current = 0
    for pages_in_book in pages:
        if pages_in_book > max_pages:
            return False
        if current + pages_in_book <= max_pages:
            current += pages_in_book
        else:
            used += 1
            current = pages_in_book
    return used <= students

def allocate_books(pages, students):
    low, high = max(pages), sum(pages)
    while low < high:
        mid = low + (high - low) // 2
        if can_allocate_books(pages, students, mid):
            high = mid
        else:
            low = mid + 1
    return low`,
      javascript: `function canAllocateBooks(pages, students, maxPages) {
  let used = 1;
  let current = 0;
  for (const pagesInBook of pages) {
    if (pagesInBook > maxPages) return false;
    if (current + pagesInBook <= maxPages) current += pagesInBook;
    else {
      used += 1;
      current = pagesInBook;
    }
  }
  return used <= students;
}

function allocateBooks(pages, students) {
  let low = Math.max(...pages);
  let high = pages.reduce((sum, value) => sum + value, 0);
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canAllocateBooks(pages, students, mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}`,
      typescript: `function canAllocateBooks(
  pages: readonly number[],
  students: number,
  maxPages: number,
): boolean {
  let used = 1
  let current = 0
  for (const pagesInBook of pages) {
    if (pagesInBook > maxPages) return false
    if (current + pagesInBook <= maxPages) current += pagesInBook
    else {
      used += 1
      current = pagesInBook
    }
  }
  return used <= students
}

function allocateBooks(pages: readonly number[], students: number): number {
  let low = pages[0]!
  let high = 0
  for (const pagesInBook of pages) {
    if (pagesInBook > low) low = pagesInBook
    high += pagesInBook
  }
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (canAllocateBooks(pages, students, mid)) high = mid
    else low = mid + 1
  }
  return low
}`,
    },
    relatedLessonSlug: 'book-allocation',
    relatedLessonHref: '/learn/book-allocation',
    tags: [
      'binary-search',
      'binary-search-on-answer',
      'greedy',
      'book-allocation',
      'minimum-feasible',
    ],
  },
]
