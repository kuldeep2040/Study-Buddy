// Shown above the (still empty) subject sections when no exam switches on a built-in list.
import { useNavigate } from 'react-router-dom';
import Card from '../ui/Card.jsx';

export default function SyllabusHint() {
  const navigate = useNavigate();
  return (
    <Card className="text-sm text-muted" data-testid="syllabus-hint">
      <p>
        Your subjects are below: add chapters to each. Preparing for JEE, NEET or a DSA interview? Add it as an exam (e.g. “JEE Main”) and the
        full list appears here.
      </p>
      <button type="button" onClick={() => navigate('/settings', { state: { open: 'exams' } })} className="-mb-2 min-h-11 font-semibold text-accent">
        Go to my exams
      </button>
    </Card>
  );
}
