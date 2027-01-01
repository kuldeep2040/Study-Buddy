// Shown above the (still empty) subject sections when no exam switches on a built-in list.
import { useNavigate } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export default function SyllabusHint() {
  const navigate = useNavigate();
  return (
    <Card data-testid="syllabus-hint">
      <VStack gap={3} hAlign="start">
        <Text as="p" display="block" color="secondary" textWrap="pretty">
          Your subjects are below: add chapters to each. Preparing for JEE, NEET or a DSA interview? Add it as an exam (e.g. “JEE Main”) and the
          full list appears here.
        </Text>
        <Button label="Go to my exams" onClick={() => navigate('/settings', { state: { open: 'exams' } })} />
      </VStack>
    </Card>
  );
}
