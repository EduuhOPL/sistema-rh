import { useState } from 'react';
import { AFDPunchImporterService, AFDParseResult } from '../../services/afdPunchImporterService';

export function useAfdImport() {
  const [afdParseResult, setAfdParseResult] = useState<AFDParseResult | null>(null);
  const [isParsingAfd, setIsParsingAfd] = useState(false);
  const [afdError, setAfdError] = useState<string | null>(null);

  const handleUploadAfdFile = (file: File) => {
    setIsParsingAfd(true);
    setAfdError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = String(reader.result ?? '');
        const result = AFDPunchImporterService.parseAFD(content);
        setAfdParseResult(result);
      } catch (err: any) {
        setAfdError(err?.message || 'Não foi possível processar o arquivo AFD selecionado.');
        setAfdParseResult(null);
      } finally {
        setIsParsingAfd(false);
      }
    };
    reader.onerror = () => {
      setAfdError('Não foi possível ler o arquivo selecionado.');
      setIsParsingAfd(false);
    };
    reader.readAsText(file, 'ISO-8859-1');
  };

  return { afdParseResult, isParsingAfd, afdError, handleUploadAfdFile };
}
