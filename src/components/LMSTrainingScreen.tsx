import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CertificateData, LMSTab, NewTrainingFormData, TrainingTrack, XAPIStatement } from './lms/types';
import { useLMSData } from './lms/useLMSData';
import { LMSHeader } from './lms/LMSHeader';
import { AdminCreateTrainingForm } from './lms/AdminCreateTrainingForm';
import { TrainingCatalogList } from './lms/TrainingCatalogList';
import { ModulePlayer } from './lms/ModulePlayer';
import { CompetenciesReportTab } from './lms/CompetenciesReportTab';
import { CertificateModal } from './lms/CertificateModal';
import { MotionContainer, MotionItem } from './ui/motion/MotionWrapper';
import { useUIStore } from '../store/useUIStore';

export const LMSTrainingScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  const { trainings, loading, userProgress, createTraining, saveProgress } = useLMSData();

  const [activeTab, setActiveTab] = useState<LMSTab>('LEARNER');
  const [selectedTrainingId, setSelectedTrainingId] = useState<string | null>(null);
  const [activeModuleIndex, setActiveModuleIndex] = useState<number>(0);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);

  const [viewingCertificate, setViewingCertificate] = useState<CertificateData | null>(null);

  const [newTraining, setNewTraining] = useState<NewTrainingFormData>({
    title: '',
    description: '',
    category: 'Onboarding',
    workloadHours: 4,
    videoUrl: '',
  });

  const [xapiStatements, setXapiStatements] = useState<XAPIStatement[]>([]);

  // Seleciona a primeira trilha assim que a lista real carregar
  useEffect(() => {
    if (!selectedTrainingId && trainings.length > 0) {
      setSelectedTrainingId(trainings[0].id);
    }
  }, [trainings, selectedTrainingId]);

  const selectedTraining = trainings.find((t) => t.id === selectedTrainingId) || null;

  const handleSelectTraining = (t: TrainingTrack) => {
    setSelectedTrainingId(t.id);
    setActiveModuleIndex(0);
    setQuizScore(null);
  };

  const handleSelectModule = (idx: number) => {
    setActiveModuleIndex(idx);
    setQuizScore(null);
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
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

      try {
        await saveProgress({
          trainingId: selectedTraining.id,
          progressPercent: newPercent,
          score: calculatedScore,
          status: newPercent === 100 ? 'COMPLETED' : 'IN_PROGRESS',
          completedAt: newPercent === 100 ? new Date().toISOString() : undefined,
          certificateCode: newPercent === 100 ? code : undefined,
        });
      } catch (err: any) {
        useUIStore.getState().addNotification({
          type: 'error',
          title: 'Não foi possível salvar seu progresso',
          message: err?.message || 'Tente novamente em instantes.',
        });
      }
    }
  };

  const handleCreateTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await createTraining(newTraining);
      setNewTraining({ title: '', description: '', category: 'Onboarding', workloadHours: 4, videoUrl: '' });
      setActiveTab('LEARNER');
      setSelectedTrainingId(created.id);
      useUIStore.getState().addNotification({
        type: 'success',
        title: 'Treinamento criado com sucesso!',
        message: `"${created.title}" já está disponível para os colaboradores.`,
      });
    } catch (err: any) {
      useUIStore.getState().addNotification({
        type: 'error',
        title: 'Não foi possível criar o treinamento',
        message: err?.message || 'Tente novamente em instantes.',
      });
    }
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
            {loading ? (
              <p className="text-xs text-ink-muted text-center py-12">Carregando treinamentos...</p>
            ) : trainings.length === 0 ? (
              <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
                <p className="text-sm font-bold text-ink">Nenhum treinamento cadastrado ainda.</p>
                {isRH && (
                  <p className="text-xs text-ink-muted mt-1">
                    Use a aba "Criar Treinamento" para cadastrar a primeira trilha da empresa.
                  </p>
                )}
              </div>
            ) : (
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
                      code: prog.certificateCode || 'CERT-PENDENTE',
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
            )}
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
