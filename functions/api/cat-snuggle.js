/**
 * Cloudflare Pages Function for Cat Snuggle magic photos.
 *
 * Route: POST /api/cat-snuggle
 * Secret: Set GEMINI_API_KEY in Cloudflare Pages -> Settings -> Variables and Secrets.
 *
 * Only accepts allow-listed cat traits and stuffy/accessory IDs so the prompt is
 * always built safely on the server and never acts as an open proxy.
 */

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-3:generateContent';

const ALLOWED_COATS = new Set([
  'Orange Tabby',
  'Tuxedo Black & White',
  'Silver Grey',
  'Calico',
  'Snowy White',
  'Midnight Black',
  'Siamese Cream',
  'Ginger & White',
]);

const ALLOWED_EYES = new Set(['Green', 'Blue', 'Gold', 'Copper', 'Odd-Eyed']);
const ALLOWED_FUR = new Set(['Short', 'Fluffy', 'Very Fluffy']);

const PERSONALITY_POSE = {
  cuddly: 'gentle loving gaze, cozy curled posture, soft sweet smile',
  playful: 'perky ears, bright playful expression, ready to pounce happily',
  sleepy: 'soft relaxed drowsy eyes, snuggled comfortably on a fluffy cream blanket',
  curious: 'adorable gentle head tilt, wide sparkling curious eyes',
};

const STUFFY_LABELS = {
  bear: 'teddy bear',
  bunny: 'fluffy bunny',
  dino: 'friendly plush dinosaur',
  mouse: 'cute squeaky plush mouse',
  unicorn: 'sparkly magic plush unicorn',
  octopus: 'smiling cozy plush octopus',
};

const ACCESSORY_LABELS = {
  scarf: 'cozy knitted scarf',
  flowers: 'spring flower crown',
  wizard: 'tiny starry wizard hat',
  bowtie: 'cute polka-dot bowtie',
  sunglasses: 'heart-shaped sunglasses',
  crown: 'tiny golden royal crown',
};

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_REF_BASE64_LEN = 2_500_000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function describeCat(traits) {
  const ageDesc = traits.isKitten ? 'tiny adorable kitten' : 'huggable cozy adult cat';
  const furDesc =
    traits.furLength === 'Short'
      ? 'soft plush short fur'
      : traits.furLength === 'Fluffy'
        ? 'fluffy medium-long fur'
        : 'extra-fluffy cloud-like long fur';
  const eyeDesc =
    traits.eyeColor === 'Odd-Eyed'
      ? 'magical heterochromia eyes (one sparkling sky blue eye and one warm honey gold eye)'
      : `big sparkling ${traits.eyeColor.toLowerCase()} eyes`;

  return `an ultra-cute, heartwarming photorealistic ${traits.color.toLowerCase()} ${ageDesc} with ${furDesc} and ${eyeDesc}`;
}

async function callGemini(apiKey, parts) {
  const res = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: '1:1', imageSize: '1K' },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const responseParts = data?.candidates?.[0]?.content?.parts;
  if (Array.isArray(responseParts)) {
    for (const part of responseParts) {
      const inline = part?.inlineData || part?.inline_data;
      if (inline?.data) {
        return {
          mimeType: inline.mimeType || inline.mime_type || 'image/png',
          data: inline.data,
        };
      }
    }
  }
  return null;
}

export async function onRequestPost(context) {
  const apiKey = context.env?.GEMINI_API_KEY;
  if (!apiKey) {
    return json(
      { error: 'not_configured', message: 'Magic camera is not configured yet.' },
      503,
    );
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ error: 'bad_request', message: 'Invalid JSON body.' }, 400);
  }

  const kind = body?.kind;
  const rawTraits = body?.traits || {};
  const traits = {
    isKitten: Boolean(rawTraits.isKitten),
    color: ALLOWED_COATS.has(rawTraits.color) ? rawTraits.color : 'Orange Tabby',
    eyeColor: ALLOWED_EYES.has(rawTraits.eyeColor) ? rawTraits.eyeColor : 'Green',
    furLength: ALLOWED_FUR.has(rawTraits.furLength) ? rawTraits.furLength : 'Fluffy',
    personality: PERSONALITY_POSE[rawTraits.personality] ? rawTraits.personality : 'cuddly',
  };

  if (kind !== 'portrait' && kind !== 'stuffy' && kind !== 'accessory') {
    return json({ error: 'bad_request', message: 'Unknown photo kind.' }, 400);
  }

  try {
    if (kind === 'portrait') {
      const pose = PERSONALITY_POSE[traits.personality];
      const prompt = [
        `Close-up centered studio portrait of ${describeCat(traits)}.`,
        `Expression: ${pose}.`,
        'Setting: warm golden-hour sunlight in a soft cream cozy bedroom with creamy bokeh background.',
        'Style: enchanting, gentle, crisp photorealistic pet photography, centered face so it frames beautifully in a circle, no text or watermarks.',
      ].join(' ');

      const img = await callGemini(apiKey, [{ text: prompt }]);
      if (!img) return json({ error: 'no_image', message: 'No image returned.' }, 502);
      return json(img);
    }

    const itemId = String(body?.itemId || '');
    const itemLabel = kind === 'stuffy' ? STUFFY_LABELS[itemId] : ACCESSORY_LABELS[itemId];
    if (!itemLabel) {
      return json({ error: 'bad_request', message: 'Unknown stuffy or accessory.' }, 400);
    }

    const actionPhrase =
      kind === 'stuffy'
        ? `happily cuddling and hugging a soft adorable plush ${itemLabel} toy with its paws`
        : `adorably wearing a cute cozy ${itemLabel}`;

    const ref = body?.referenceImage;
    if (
      ref &&
      typeof ref.data === 'string' &&
      ref.data.length > 0 &&
      ref.data.length <= MAX_REF_BASE64_LEN &&
      ALLOWED_MIMES.has(ref.mimeType)
    ) {
      try {
        const editPrompt = [
          'Keep this exact same cat with the same face, fur color, markings, fluffiness, and eye color.',
          `Show this exact cat ${actionPhrase}, centered in warm golden-hour cozy bedroom lighting with creamy bokeh.`,
          'Photorealistic, heartwarming, gentle pet photography, centered framing, no text or watermarks.',
        ].join(' ');

        const edited = await callGemini(apiKey, [
          { inline_data: { mime_type: ref.mimeType, data: ref.data } },
          { text: editPrompt },
        ]);
        if (edited) return json(edited);
      } catch {
        // Fall through to trait-based generation below
      }
    }

    const fallbackPrompt = [
      `Close-up centered heartwarming photorealistic portrait of ${describeCat(traits)}, ${actionPhrase}.`,
      'Warm golden sunlight in a cozy cream bedroom with dreamy bokeh background, centered framing, no text or watermarks.',
    ].join(' ');

    const generated = await callGemini(apiKey, [{ text: fallbackPrompt }]);
    if (!generated) return json({ error: 'no_image', message: 'No image returned.' }, 502);
    return json(generated);
  } catch (err) {
    console.error('cat-snuggle function error:', err);
    return json({ error: 'upstream_error', message: 'Could not create photo right now.' }, 502);
  }
}
