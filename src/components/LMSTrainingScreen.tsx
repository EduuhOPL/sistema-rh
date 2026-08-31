import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CertificateData, LMSTab, NewTrainingFormData, TrainingTrack, UserTrainingProgress, XAPIStatement } from './lms/types';
import { INITIAL_TRAININGS } from './lms/mockData';
import { LMSHeader } from './lms/LMSHeader';
import { AdminCreateTrainingForm } from './lms/AdminCreateTrainingForm';
import { TrainingCatalogList } from './lms/TrainingCatalogList';
import { ModulePlayer } from './lms/ModulePlayer';
import { CompetenciesReportTab } from './lms/CompetenciesReportTab';
import { CertificateModal } from './lms/CertificateModal';
import { MotionContainer, MotionItem } from './ui/motion/MotionWrapper';

export const LMSTrainingScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  const [trainings, setTrainings] = useState<TrainingTrack[]>(INITIAL_TRAININGS);
  const [activeTab, setActiveTab] = useState<LMSTab>('LEARNER');

  const [selectedTraining, setSelectedTraining] = useState<TrainingTrack | null>(INITIAL_TRAININGS[0]);
  const [activeModuleIndex, setActiveModuleIndex] = useState<number>(0);

  const [userProgress, setUserProgress] = useState<Record<string, UserTrainingProgress>>({
    'tr-101': { trainingId: 'tr-101', progressPercent: 50, status: 'IN_PROGRESS' },
  });

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);

  const [viewingCertificate, setViewingCertificate] = useState<CertificateData | null>(null);

  const [newTraining, setNewTraining] = useState<NewTrainingFormData>({
    title: '',
    description: '',
    category: 'Onboarding',
    workloadHours: 4,
    videoUrl: 'https://www.youtube.com/embed/inWWhr5tnEA',
  });

  const [xapiStatements, setXapiStatements] = useState<XAPIStatement[]>([
    {
      timestamp: '2026-08-21 09:00:15',
      actor: profile?.fullName || 'Eduardo Souza',
      verb: 'experienced',
      objectName: 'Pacote SCORM: Segurança da Informação & LGPD 2026',
    },
    {
      timestamp: '2026-08-21 09:05:40',
      actor: profile?.fullName || 'Eduardo Souza',
      verb: 'answered',
      objectName: 'Quiz Interativo SCORM - Questão 1 (Phishing)',
      result: { score: 100, success: true },
    },
    {
      timestamp: '2026-08-21 09:10:02',
      actor: profile?.fullName || 'Eduardo Souza',
      verb: 'passed',
      objectName: 'Módulo 2: Segurança & LGPD',
      result: { score: 100, completion: true },
    },
  ]);

  const handleSelectTraining = (t: TrainingTrack) => {
    setSelectedTraining(t);
    setActiveModuleIndex(0);
    setQuizScore(null);
  };

  const handleSelectModule = (idx: number) => {
    setActiveModuleIndex(idx);
    setQuizScore(null);
  };

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTraining) return;

    const currentModule = selectedTraining.modules[activeModuleIndex];
    if (!currentModule?.quiz) return;

    let correctCount = 0;
    currentModule.quiz.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctOptionIndex) correctCount++;
    });

    const calculatedScore = Math.round((correctCount / currentModule.quiz.length) * 100);
    setQuizScore(calculatedScore);

    if (calculatedScore >= 70) {
      const isLastModule = activeModuleIndex === selectedTraining.modules.length - 1;
      const newPercent = isLastModule ? 100 : Math.round(((activeModuleIndex + 1) / selectedTraining.modules.length) * 100);
      const code = `CERT-${profile?.id.substring(0, 8)}-${Date.now().toString(36).toUpperCase()}`;

      setUserProgress((prev) => ({
        ...prev,
        [selectedTraining.id]: {
          trainingId: selectedTraining.id,
          progressPercent: newPercent,
          score: calculatedScore,
          status: newPercent === 100 ? 'COMPLETED' : 'IN_PROGRESS',
          completedAt: newPercent === 100 ? new Date().toISOString() : undefined,
          certificateCode: newPercent === 100 ? code : undefined,
        },
      }));
    }
  };

  const handleCreateTraining = (e: React.FormEvent) => {
    e.preventDefault();
    const createdTrack: TrainingTrack = {
      id: `tr-${Date.now()}`,
      title: newTraining.title,
      description: newTraining.description,
      category: newTraining.category,
      workloadHours: newTraining.workloadHours,
      modules: [
        {
          id: `mod-${Date.now()}`,
          title: `Módulo Introdução - ${newTraining.title}`,
          videoUrl: newTraining.videoUrl,
        },
      ],
    };

    setTrainings((prev) => [...prev, createdTrack]);
    setNewTraining({ title: '', description: '', category: 'Onboarding', workloadHours: 4, videoUrl: '' });
    setActiveTab('LEARNER');
    setSelectedTraining(createdTrack);
  };

  const emitXAPIStatement = (verb: XAPIStatement['verb'], objName: string) => {
    const statement: XAPIStatement = {
      timestamp: new Date().toLocaleTimeString(),
      actor: profile?.fullName || 'Colaborador',
      verb,
      objectName: objName,
      result: { completion: true, success: true, score: 100 },
    };
    setXapiStatements((prev) => [statement, ...prev]);
  };

  const currentModule = selectedTraining?.modules[activeModuleIndex];

  return (
    <MotionContainer className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">
        <MotionItem>
          <LMSHeader activeTab={activeTab} onChange={setActiveTab} isRH={isRH} />
        </MotionItem>

        {activeTab === 'RH_ADMIN' && isRH && (
          <MotionItem>
            <AdminCreateTrainingForm formData={newTraining} setFormData={setNewTraining} onSubmit={handleCreateTraining} />
          </MotionItem>
        )}

        {activeTab === 'LEARNER' && (
          <MotionItem>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <TrainingCatalogList
                trainings={trainings}
                userProgress={userProgress}
                selectedTrainingId={selectedTraining?.id}
                onSelectTraining={handleSelectTraining}
                onViewCertificate={(t, prog) =>
                  setViewingCertificate({
                    trainingTitle: t.title,
                    studentName: profile?.fullName || 'Colaborador',
                    workload: t.workloadHours,
                    completedAt: prog.completedAt || new Date().toISOString(),
                    code: prog.certificateCode || 'CERT-8891-A',
                  })
                }
              />

              {selectedTraining && (
                <ModulePlayer
                  training={selectedTraining}
                  activeModuleIndex={activeModuleIndex}
                  onSelectModule={handleSelectModule}
                  selectedAnswers={selectedAnswers}
                  onSelectAnswer={(questionId, optionIndex) => setSelectedAnswers({ ...selectedAnswers, [questionId]: optionIndex })}
                  quizScore={quizScore}
                  onSubmitQuiz={handleQuizSubmit}
                  xapiStatements={xapiStatements}
                  onSimulateXAPI={() => emitXAPIStatement('experienced', `${selectedTraining.title} - ${currentModule?.title}`)}
                />
              )}
            </div>
          </MotionItem>
        )}

        {activeTab === 'COMPETENCIAS' && (
          <MotionItem>
            <CompetenciesReportTab />
          </MotionItem>
        )}

        {viewingCertificate && <CertificateModal certificate={viewingCertificate} onClose={() => setViewingCertificate(null)} />}
      </div>
    </MotionContainer>
  );
};

export default LMSTrainingScreen;
