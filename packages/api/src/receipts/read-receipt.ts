import {
  domainSchema,
  ITEM_SUB_CATEGORIES,
  MAX_AMOUNT_CENTS,
  type ReceiptItemInput,
} from '@walletwiz/validators';
import { z } from 'zod';

export const READ_TIMEOUT_MS = 180_000;

export interface OpenRouterConfig {
  apiKey: string;
  /** An OpenRouter model id. It must accept images and support structured outputs. */
  model: string;
}

export interface ReceiptReading {
  merchantName: string | null;
  /** Its website, such as 'costco.com', to show its logo. */
  merchantDomain: string | null;
  /** 'YYYY-MM-DD' */
  date: string | null;
  categoryName: string | null;
  items: ReceiptItemInput[];
  discountCents: number;
  taxCents: number;
  feesCents: number;
  totalCents: number | null;
}

interface ReadInput {
  /** JPEG photos in page order. */
  photos: Uint8Array[];
  categoryNames: string[];
  knownMerchants: string[];
}

/** Asks the model what's on a receipt. `reading` is null if the photos don't show one. */
export async function readReceipt(
  { apiKey, model }: OpenRouterConfig,
  { photos, categoryNames, knownMerchants }: ReadInput,
): Promise<{ model: string; rawOutput: string; reading: ReceiptReading | null }> {
  const outputSchema = createOutputSchema(categoryNames);

  const response = await fetch('https://openrouter.ai/api/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: createPrompt(knownMerchants) },
            ...photos.map((photo) => ({
              type: 'input_image',
              detail: 'high',
              image_url: `data:image/jpeg;base64,${Buffer.from(photo).toString('base64')}`,
            })),
          ],
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'receipt',
          strict: true,
          schema: z.toJSONSchema(outputSchema),
        },
      },
      max_output_tokens: 16_000,
      // Only use providers that honor the schema and don't keep people's receipts.
      provider: { require_parameters: true, data_collection: 'deny' },
    }),
  });

  const body = await response.text();
  if (!response.ok) {
    throw new Error(`OpenRouter answered ${response.status}: ${body.slice(0, 1000)}`);
  }
  // Failures after the model has started still arrive with status 200.
  const result = responseSchema.parse(JSON.parse(body));
  const rawOutput = result.output
    .filter(({ type }) => type === 'message')
    .flatMap(({ content }) => content ?? [])
    .map(({ text }) => text ?? '')
    .join('');
  if (result.status !== 'completed' || !rawOutput) {
    throw new Error(`OpenRouter didn't finish (${result.status}): ${body.slice(0, 1000)}`);
  }

  const output = outputSchema.parse(JSON.parse(rawOutput));
  return {
    model: result.model,
    rawOutput,
    reading: output.isReceipt ? toReading(output) : null,
  };
}

const responseSchema = z.object({
  model: z.string(),
  status: z.string(),
  output: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ text: z.string().nullish() })).nullish(),
    }),
  ),
});

// No min/max or formats: several providers reject them in strict schemas.
// Amounts are in dollars because models copy printed numbers more reliably than
// they convert them.
function createOutputSchema(categoryNames: string[]) {
  return z.object({
    isReceipt: z.boolean().describe('False if the photos show no receipt, bill or invoice'),
    merchantName: z
      .string()
      .nullable()
      .describe('Brand name in normal capitalization, without branch number or city'),
    merchantDomain: z
      .string()
      .nullable()
      .describe(
        'Domain of the brand\'s website in the country of the receipt, e.g. "metro.ca" for a Metro supermarket in Quebec, whether or not it is printed. Null for an independent business whose website is not printed, or if unsure',
      ),
    date: z.string().nullable().describe('Purchase date as YYYY-MM-DD, null if not readable'),
    category: z
      .enum(categoryNames)
      .nullable()
      .describe('The budget category that fits the receipt as a whole, null if none does'),
    items: z.array(
      z.object({
        rawName: z.string().describe('Exactly as printed, e.g. "GV 2% MLK 4L"'),
        name: z.string().describe('Short and readable, e.g. "Milk 2% 4L"'),
        subCategory: z.enum(ITEM_SUB_CATEGORIES),
        quantity: z.number().describe('Count, or the weight for items sold by weight. 1 if unsure'),
        total: z
          .number()
          .describe(
            'The price printed on the line, less any discount the receipt subtracts from it',
          ),
      }),
    ),
    discount: z
      .number()
      .describe(
        'Discounts subtracted from the whole purchase, such as a coupon, as a positive number. 0 if none. Never "You saved" amounts or savings summaries',
      ),
    tax: z.number().describe('All taxes added together, 0 if none'),
    fees: z.number().describe('Deposits, bag fees, delivery and tips added together, 0 if none'),
    total: z.number().nullable().describe('Final amount charged, null if not readable'),
  });
}

function createPrompt(knownMerchants: string[]) {
  return [
    'These photos show one receipt, possibly over several pages. Read it for a budgeting app.',
    '- Pages can overlap. List each purchased line once, in printed order.',
    '- Only list products and services as items. Subtotals, taxes, fees, payments, change and loyalty points are not items.',
    "- An item's total is the price printed on its line. That is what was paid for it.",
    '- Lines such as "YOU SAVED $3.53" under an item, or a savings summary at the end, only show what a sale saved. The printed prices already include those savings, so ignore these lines.',
    '- A discount only counts if the receipt subtracts it as its own amount in the price column, such as "-1.50" or "1.50-". If it belongs to the item above it, subtract it from that item\'s total. Otherwise add it to "discount".',
    '- "total" is what was charged after tax and discounts, not the cash handed over.',
    '- The items, minus "discount", plus "tax" and "fees", should come to "total". If they come to less, you have probably subtracted savings that were already in the prices.',
    '- Returned items have a negative total.',
    '- Never change a printed number to make the sums work, and never invent items you cannot read.',
    `- Today is ${new Date().toISOString().slice(0, 10)}. Use it to settle unclear dates such as 03/04/26; receipts are usually recent and never from the future.`,
    knownMerchants.length > 0
      ? `- If the merchant is one of these, use exactly this name: ${JSON.stringify(knownMerchants)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Turns the model's answer into values that are safe to store. */
function toReading(output: z.infer<ReturnType<typeof createOutputSchema>>): ReceiptReading {
  const totalCents = output.total === null ? null : toCents(output.total);
  return {
    merchantName: output.merchantName?.trim().slice(0, 60) || null,
    merchantDomain: toDomain(output.merchantDomain),
    date: toPastDate(output.date),
    categoryName: output.category,
    items: output.items.slice(0, 500).map((item) => ({
      rawName: item.rawName.trim().slice(0, 200) || null,
      name: (item.name.trim() || item.rawName.trim() || 'Item').slice(0, 100),
      subCategory: item.subCategory,
      quantity: item.quantity > 0 && item.quantity <= 100_000 ? item.quantity : 1,
      totalCents: toCents(item.total),
    })),
    discountCents: Math.abs(toCents(output.discount)),
    taxCents: toCents(output.tax),
    feesCents: toCents(output.fees),
    // An expense must be more than zero, so a refund is left for the user to fill in.
    totalCents: totalCents && totalCents > 0 ? totalCents : null,
  };
}

/** Takes 'https://www.costco.com/stores' too. Null unless it looks like a website. */
function toDomain(website: string | null) {
  const domain = website
    ?.replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .split(/[/?#]/)[0];
  return domainSchema.safeParse(domain).data ?? null;
}

function toCents(dollars: number) {
  const cents = Math.round(dollars * 100);
  if (Math.abs(cents) > MAX_AMOUNT_CENTS) {
    throw new Error(`The model returned an impossible amount: ${dollars}`);
  }
  return cents;
}

/** Null unless it's a real date that isn't in the future. */
function toPastDate(value: string | null) {
  const date = z.iso.date().safeParse(value);
  // A day's slack, because the phone can be a calendar day ahead of UTC.
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return date.success && date.data <= tomorrow ? date.data : null;
}
