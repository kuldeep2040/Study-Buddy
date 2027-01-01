// A small number tile ("Daily average 5h 04m"), in a light sky blue.
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export default function StatTile({ label, value, unit }) {
  return (
    <Card className="tile-tint">
      <VStack gap={1}>
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        <p>
          <span className="font-(family-name:--font-family-heading) text-xl font-bold tracking-tight">{value}</span>
          {unit && <span className="ml-1.5 text-(--color-text-secondary)">{unit}</span>}
        </p>
      </VStack>
    </Card>
  );
}
