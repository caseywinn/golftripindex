import Link from "next/link";
import styles from "../../styles/trips.module.css";
import { getPublishedTripsWithFirstCourse } from "../../lib/airtable";
import type { Metadata } from "next";
import TripsWithFilters from "../../components/TripsWithFilters";
import { REGIONS } from "../../lib/filters";
import { SITE_URL } from "../../lib/seo";
import { JsonLd } from "@/components/JsonLd";
import EmailSignup from "@/components/EmailSignup";

export const metadata: Metadata = {
  title: "Best Golf Trips USA 2027: Complete Rankings, Costs & Guide",
  description: "Independent rankings of America's best golf trips for 2027, rated on course quality, lodging, food, cost, and vibe — with per-person trip costs and best months for every destination.",
  alternates: { canonical: `${SITE_URL}/trips` },
};

export default async function TripsPage() {
  const rawTrips = await getPublishedTripsWithFirstCourse();

  // Strip large text fields that are only needed on individual trip pages,
  // not the list view — keeps the server→client payload under 150KB.
  const trips = rawTrips.map(({ id, slug, name, secondaryName, currentRanking, previousRanking,
    durationMinDays, durationMaxDays, driving, stayType, leadTime, costTier, overview,
    golfRating, lodgingRating, foodRating, vibeRating, overallRating,
    region, state, seasons, peakMonths, top100Count, firstCourse }) => ({
    id, slug, name, secondaryName, currentRanking, previousRanking,
    durationMinDays, durationMaxDays, driving, stayType, leadTime, costTier, overview,
    golfRating, lodgingRating, foodRating, vibeRating, overallRating,
    region: region ?? undefined,
    state: state ?? undefined,
    seasons: seasons ?? undefined,
    peakMonths: peakMonths ?? undefined,
    top100Count,
    firstCourse: firstCourse ? { slug: firstCourse.slug } : undefined,
  }));

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "2027 Golf Trip Rankings",
    description: "Independent rankings of America's best golf trips, rated on courses, lodging, food, cost, and vibe.",
    url: `${SITE_URL}/trips`,
    itemListElement: trips
      .filter((t) => t.currentRanking != null)
      .sort((a, b) => (a.currentRanking ?? 999) - (b.currentRanking ?? 999))
      .slice(0, 50)
      .map((t, i) => ({
        "@type": "ListItem",
        position: t.currentRanking ?? i + 1,
        name: t.name,
        url: `${SITE_URL}/trips/${t.slug}`,
      })),
  };

  const ranked = trips
    .filter((t) => t.currentRanking != null)
    .sort((a, b) => (a.currentRanking ?? 999) - (b.currentRanking ?? 999));
  const topNames = ranked.slice(0, 5).map((t) => t.name).join(", ");
  const faqs = [
    {
      q: "What is the best golf trip in the USA?",
      a: `${ranked[0]?.name ?? "Bandon Dunes"} is Golf Trip Index's #1-ranked golf trip for 2027 (${ranked[0]?.overallRating?.toFixed(2) ?? "9.72"}/10), followed by ${ranked[1]?.name ?? "Sand Valley"} and ${ranked[2]?.name ?? "the Pinehurst area"}. The right pick still depends on budget and booking window — the full ranking above scores every destination on golf, lodging, food and vibe.`,
    },
    {
      q: "What are the best golf trip destinations for 2027?",
      a: `GTI's top five for 2027: ${topNames}. For value, look further down the table — several top-25 trips cost roughly half the bucket-list resorts.`,
    },
    {
      q: "How much does a golf trip cost per person?",
      a: "Budget roughly $700–$1,100 per person for value destinations, $1,200–$1,800 mid-tier, $2,000–$3,000 premium, and $3,000+ for bucket-list trips — 3–4 days, excluding flights. Cost tiers in the ranking table map to those bands.",
    },
    {
      q: "How far in advance should you book a golf trip?",
      a: "It depends on the destination: prime Bandon Dunes dates book 18–24 months out and Sand Valley summer lodging a year or more, while most destinations open tee times 60–90 days ahead. At resort destinations, book lodging before tee times — rooms are usually the bottleneck.",
    },
    {
      q: "When is the best time of year for a golf trip?",
      a: "Shoulder season — typically 4–6 weeks either side of peak — is cheaper with similar conditions at most destinations. October is the single best month for much of the country.",
    },
  ];
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const content =
    trips.length > 0 ? (
      <TripsWithFilters trips={trips} pageSize={20} />
    ) : (
      <p style={{ color: "#6b7280", fontSize: 15, padding: "40px 0" }}>
        No trips published yet. Check back soon.
      </p>
    );

  return (
    <main className={styles.page}>
      <JsonLd data={itemListSchema} />
      <JsonLd data={faqSchema} />
      <section className={styles.banner}>
        <div className={styles.bannerMedia} aria-hidden="true" />
        <div className={styles.bannerPanel}>
          <h1 className={styles.bannerTitle}>Best Golf Trips in the USA: The 2027 Rankings</h1>
          <div className={styles.bannerSub}>
            {ranked[0]?.name} is the best golf trip in America for 2027, followed by {ranked[1]?.name} and {ranked[2]?.name} — but the right trip depends on budget and booking window. GTI ranks {ranked.length} destinations by golf, lodging, food and vibe, with realistic costs for each. Updated December 2026 for the 2027 season.
          </div>
          <div className={styles.segment}>
            <Link
              href="/trips"
              className={`${styles.segmentItem} ${styles.active}`}
            >
              Trips (2–5 days)
            </Link>
            <Link href="/journeys" className={styles.segmentItem}>
              Journeys (6+ days)
            </Link>
          </div>
        </div>
      </section>

      <section className={styles.listWrap}>
        <div className={styles.listInner}>{content}</div>
      </section>

      <section className={styles.listWrap}>
        <div className={styles.listInner}>
          <h2 className={styles.editorialHeading}>2027 Rankings at a Glance</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "2px solid #0b0f1a" }}>
                  <th style={{ padding: "8px 10px" }}>Rank</th>
                  <th style={{ padding: "8px 10px" }}>Destination</th>
                  <th style={{ padding: "8px 10px" }}>Overall</th>
                  <th style={{ padding: "8px 10px" }}>Cost tier</th>
                  <th style={{ padding: "8px 10px" }}>Best months</th>
                  <th style={{ padding: "8px 10px" }}>Days</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((t) => (
                  <tr key={t.slug} style={{ borderBottom: "1px solid #e5e7eb" }}>
                    <td style={{ padding: "8px 10px" }}>{t.currentRanking}</td>
                    <td style={{ padding: "8px 10px" }}>
                      <Link href={`/trips/${t.slug}`} style={{ color: "#0b0f1a", fontWeight: 600 }}>{t.name}</Link>
                    </td>
                    <td style={{ padding: "8px 10px" }}>{t.overallRating?.toFixed(2)}</td>
                    <td style={{ padding: "8px 10px" }}>{"$".repeat(t.costTier)}</td>
                    <td style={{ padding: "8px 10px" }}>{t.peakMonths?.join(", ") ?? "—"}</td>
                    <td style={{ padding: "8px 10px" }}>{t.durationMinDays}–{t.durationMaxDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: 13, color: "#6b7280", marginTop: 12 }}>
            Cost tier = realistic all-in estimate per person for 3–4 days, excluding flights. Planning by occasion instead? See{" "}
            <Link href="/articles/bachelor-party-golf-trips">bachelor party golf trips</Link>,{" "}
            <Link href="/articles/spouse-friendly-trip">golf resorts for couples</Link>,{" "}
            <Link href="/articles/budget-golf-trips-usa">budget golf trips</Link> and{" "}
            <Link href="/articles/golf-trips-under-1000">golf trips under $1,000</Link>.
          </p>
          <h2 className={styles.editorialHeading} style={{ marginTop: 48 }}>Golf Trip Rankings: FAQs</h2>
          {faqs.map((f) => (
            <div key={f.q} style={{ marginBottom: 20, maxWidth: 760 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0b0f1a", marginBottom: 6 }}>{f.q}</h3>
              <p style={{ fontSize: 15, color: "#374151", lineHeight: 1.7 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.editorial}>
        <div className={styles.editorialInner}>
          <h2 className={styles.editorialHeading}>About These Rankings</h2>
          <div className={styles.editorialBody}>
            <p>
              GTI ranks golf trips, not golf courses. A destination earns its position by
              delivering a complete experience: the quality of the golf, the lodging situation,
              the food, the overall vibe, and whether the cost makes sense relative to what you
              get. A course lineup full of Top 100 holes still produces a bad trip if the lodge
              is a Marriott Courtyard and dinner is a gas station.
            </p>
            <p>
              Each destination is scored across four categories — golf, lodging, food and vibe — with cost shown separately as a tier, so a great-value trip is not punished for being cheap. Golf quality carries the most
              weight, but the rating reflects the full trip. Bandon Dunes sits at the top because
              the courses are exceptional AND because the on-property experience matches them.
              RTJ Trail scores well on value because the course quality dramatically exceeds what
              the price suggests. Destinations that punch below their price point fall accordingly.
            </p>
            <p>
              The rankings are updated annually. A destination that slips in maintenance, changes
              its booking model, or gets significantly more expensive relative to alternatives
              will move. A new course that opens and changes a destination&apos;s calculus gets
              reflected in the next update cycle.
            </p>
            <h3 className={styles.editorialSubheading}>How to Use the Rankings</h3>
            <p>
              Start with the full ranked list, then use the filters. Sorting by region narrows
              to destinations within a reasonable drive or short flight. The budget filter removes
              trips that are genuinely out of range for your group. Duration filters out week-long
              resort trips when you only have a weekend.
            </p>
            <p>
              The cost tier on each trip page reflects the realistic all-in estimate per person for
              three to four days, excluding flights. It includes lodging, green fees, and a
              reasonable food and incidentals budget. It does not include airfare, because that
              variable is too dependent on your origin city to be meaningful in a ranking.
            </p>
            <h3 className={styles.editorialSubheading}>Regional Overview</h3>
            <p>
              <strong>Southeast:</strong> Florida and the Carolinas anchor the region.{" "}
              <Link href="/articles/best-golf-trips-florida">Florida</Link> offers year-round play
              with Streamsong and Cabot Citrus Farms as the flagship destinations.{" "}
              <Link href="/articles/best-golf-trips-north-carolina">North Carolina&apos;s</Link>{" "}
              Sandhills give you Pinehurst No. 2 and 40 surrounding courses within 20 miles.
            </p>
            <p>
              <strong>Midwest:</strong>{" "}
              <Link href="/articles/best-golf-trips-michigan">Michigan</Link> is the most
              underrated public golf state in the country. Arcadia Bluffs belongs on any serious
              golfer&apos;s bucket list.{" "}
              <Link href="/articles/best-golf-trips-wisconsin">Wisconsin</Link> offers two
              completely different world-class experiences: Sand Valley&apos;s minimalist
              architecture and Kohler&apos;s full resort luxury.
            </p>
            <p>
              <strong>Pacific Northwest:</strong>{" "}
              <Link href="/articles/best-golf-trips-oregon">Oregon&apos;s</Link> Bandon Dunes is
              the benchmark for American links golf. Five courses, walking only, no distractions.
              Plan 12 to 18 months out for summer travel.
            </p>
            <p>
              For step-by-step booking logistics that apply to any destination on this list,
              see the <Link href="/articles/how-to-plan-a-golf-trip">golf trip planning guide</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.listWrap}>
        <div className={styles.listInner}>
          <EmailSignup
            heading="Get the 2027 rankings + booking deadlines."
            subtext="The full rankings and the dates that matter — Bandon's 2028 drawing closes Jan 3, 2027."
            buttonText="Send it"
          />
        </div>
      </section>

      <section className={styles.guidesStrip}>
        <div className={styles.guidesInner}>
          <div className={styles.guidesGroup}>
            <span className={styles.guidesLabel}>Plan your trip</span>
            <div className={styles.guidesLinks}>
              <Link href="/articles/how-to-plan-a-golf-trip">How to Plan a Golf Trip</Link>
              <Link href="/articles/golf-trip-packing-list">Packing List</Link>
              <Link href="/articles/bachelor-party-golf-trips">Bachelor Party Trips</Link>
              <Link href="/articles/ship-the-clubs-or-fly">Ship the Clubs or Fly?</Link>
              <Link href="/articles/spouse-friendly-trip">Spouse-Friendly Trips</Link>
              <Link href="/articles/best-weekend-golf-trips">Best Weekend Trips</Link>
            </div>
          </div>
          <div className={styles.guidesDivider} />
          <div className={styles.guidesGroup}>
            <span className={styles.guidesLabel}>Browse by region</span>
            <div className={styles.guidesLinks}>
              {REGIONS.map((r) => (
                <Link key={r.slug} href={`/trips/region/${r.slug}`}>
                  {r.label}
                </Link>
              ))}
            </div>
          </div>
          <div className={styles.guidesDivider} />
          <div className={styles.guidesGroup}>
            <span className={styles.guidesLabel}>By destination</span>
            <div className={styles.guidesLinks}>
              <Link href="/articles/best-golf-trips-florida">Florida</Link>
              <Link href="/articles/best-golf-trips-north-carolina">North Carolina</Link>
              <Link href="/articles/best-golf-trips-michigan">Michigan</Link>
              <Link href="/articles/best-golf-trips-wisconsin">Wisconsin</Link>
              <Link href="/articles/best-golf-trips-oregon">Oregon</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
