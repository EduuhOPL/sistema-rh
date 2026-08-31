import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { useTimesheetData } from './timesheet/useTimesheetData';
import { useAdjustmentModal } from './timesheet/useAdjustmentModal';
import { RealtimeNotificationBanner } from './timesheet/RealtimeNotificationBanner';
import { EmployeeSelectorPanel } from './timesheet/EmployeeSelectorPanel';
import { TimesheetHeader } from './timesheet/TimesheetHeader';
import { MonthSummaryCards } from './timesheet/MonthSummaryCards';
import { TimesheetTable } from './timesheet/TimesheetTable';
import { AdjustmentModal } from './timesheet/AdjustmentModal';
import { MotionContainer, MotionItem } from './ui/motion/MotionWrapper';

export const TimesheetScreen: React.FC = () => {
  const { profile } = useAuth();
  const addNotification = useUIStore((s) => s.addNotification);
  const isManagerOrAdmin = profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN';

  const {
    selectedYear,
    setSelectedYear,
    selectedMonth,
    setSelectedMonth,
    filteredEmployees,
    selectedEmployeeId,
    setSelectedEmployeeId,
    employeeSearchQuery,
    setEmployeeSearchQuery,
    selectedEmployeeProfile,
    isLoading,
    timesheetData,
    monthSummary,
    realtimeNotification,
    dismissRealtimeNotification,
    handleQuickReviewAdjustment,
    fetchMonthData,
  } = useTimesheetData(profile, isManagerOrAdmin);

  const {
    isModalOpen,
    selectedDay,
    formData,
    setFormData,
    isSubmitting,
    openForSlot,
    close,
    submit,
  } = useAdjustmentModal({
    profile,
    selectedEmployeeId,
    selectedEmployeeProfile,
    isManagerOrAdmin,
    onSaved: fetchMonthData,
  });

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    const { ok, message } = await submit(e);
    addNotification({ type: ok ? 'success' : 'error', message });
  };

  const handleQuickReview = async (adjId: string, newStatus: 'APPROVED' | 'REJECTED') => {
    const { ok, message } = await handleQuickReviewAdjustment(adjId, newStatus);
    addNotification({ type: ok ? 'success' : 'error', message });
  };

  return (
    <MotionContainer className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white">
      <div className="max-w-6xl w-full mx-auto space-y-6">
        {realtimeNotification && (
          <MotionItem>
            <RealtimeNotificationBanner notification={realtimeNotification} onDismiss={dismissRealtimeNotification} />
          </MotionItem>
        )}

        {isManagerOrAdmin && (
          <MotionItem>
            <EmployeeSelectorPanel
              currentUserId={profile?.id}
              selectedEmployeeId={selectedEmployeeId}
              onSelectEmployee={setSelectedEmployeeId}
              employeesList={filteredEmployees}
              employeeSearchQuery={employeeSearchQuery}
              onSearchChange={setEmployeeSearchQuery}
            />
          </MotionItem>
        )}

        <MotionItem>
          <TimesheetHeader
            employeeProfile={selectedEmployeeProfile}
            selectedYear={selectedYear}
            onYearChange={setSelectedYear}
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            timesheetData={timesheetData}
          />
        </MotionItem>

        <MotionItem>
          <MonthSummaryCards
            workedFormatted={monthSummary.workedFormatted}
            balanceFormatted={monthSummary.balanceFormatted}
            balanceValue={monthSummary.balanceValue}
            inconsistencies={monthSummary.inconsistencies}
          />
        </MotionItem>

        <MotionItem>
          <TimesheetTable
            isLoading={isLoading}
            timesheetData={timesheetData}
            isManagerOrAdmin={isManagerOrAdmin}
            onOpenSlot={openForSlot}
            onQuickReview={handleQuickReview}
          />
        </MotionItem>

        <AdjustmentModal
          isOpen={isModalOpen}
          selectedDay={selectedDay}
          employeeFullName={selectedEmployeeProfile?.fullName}
          formData={formData}
          setFormData={setFormData}
          isManagerOrAdmin={isManagerOrAdmin}
          isSubmitting={isSubmitting}
          onClose={close}
          onSubmit={handleSubmitAdjustment}
        />
      </div>
    </MotionContainer>
  );
};

export default TimesheetScreen;
