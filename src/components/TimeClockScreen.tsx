import React from 'react';
import { TimeClockHeader } from './timeclock/TimeClockHeader';
import { ClockPunchCard } from './timeclock/ClockPunchCard';
import { ReceiptCard } from './timeclock/ReceiptCard';
import { DeviceTrustCard } from './timeclock/DeviceTrustCard';
import { GeofenceCard } from './timeclock/GeofenceCard';
import { TodayLogsCard } from './timeclock/TodayLogsCard';
import { useTimeClockData } from './timeclock/useTimeClockData';

export const TimeClockScreen: React.FC = () => {
  const {
    profile,
    isOffline,
    currentTime,
    clockSynced,
    selectedType,
    setSelectedType,
    todayLogs,
    isLoading,
    pinCode,
    pinError,
    deviceInfo,
    isDeviceTrusted,
    lastReceipt,
    location,
    companyGeofence,
    geoConsent,
    handlePinDigit,
    handlePinDelete,
    handlePinClear,
    handleRegisterPunch,
  } = useTimeClockData();

  return (
    <div className="space-y-6 font-sans text-ink max-w-5xl mx-auto pb-12">
      <TimeClockHeader isOffline={isOffline} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <ClockPunchCard
            currentTime={currentTime}
            clockSynced={clockSynced}
            isOffline={isOffline}
            selectedType={selectedType}
            onSelectType={setSelectedType}
            pinCode={pinCode}
            pinError={pinError}
            isLoading={isLoading}
            onPinDigit={handlePinDigit}
            onPinDelete={handlePinDelete}
            onPinClear={handlePinClear}
            onRegisterPunch={handleRegisterPunch}
          />

          {lastReceipt && <ReceiptCard receipt={lastReceipt} employeeName={profile?.fullName} />}
        </div>

        <div className="space-y-6">
          <DeviceTrustCard deviceInfo={deviceInfo} isDeviceTrusted={isDeviceTrusted} />
          <GeofenceCard location={location} company={companyGeofence} consent={geoConsent} />
          <TodayLogsCard logs={todayLogs} />
        </div>
      </div>
    </div>
  );
};

export default TimeClockScreen;
