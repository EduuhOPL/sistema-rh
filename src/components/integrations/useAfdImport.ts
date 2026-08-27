import { useState } from 'react';
import { AFDPunchImporterService, AFDParseResult } from '../../services/afdPunchImporterService';
import { SAMPLE_AFD_FILE } from './mockData';

export function useAfdImport() {
  const [afdParseResult, setAfdParseResult] = useState<AFDParseResult | null>(null);
  const [isParsingAfd, setIsParsingAfd] = useState(false);

  const handleSimulateAfdUpload = () => {
    setIsParsingAfd(true);
    setTimeout(() => {
      const result = AFDPunchImporterService.parseAFD(SAMPLE_AFD_FILE);
      setAfdParseResult(result);
      setIsParsingAfd(false);
    }, 600);
  };

  return { afdParseResult, isParsingAfd, handleSimulateAfdUpload };
}
