import Link from 'next/link';

export default function RoutingCoverage() {
    const coverage = process.env.NEXT_PUBLIC_ROUTING_COVERAGE?.trim();

    return (
        <div className="font-semibold text-gray-600">
            {coverage ? `Coverage: ${coverage} ` : 'Routing coverage: '}
            <Link href="/docs#explore-a-closure-aware-route" className="underline">
                {coverage ? 'Details' : 'See details'}
            </Link>
        </div>
    );
}
