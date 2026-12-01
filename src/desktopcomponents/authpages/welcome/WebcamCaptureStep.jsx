import { useCallback, useRef, useState } from 'react';
import { Camera, RotateCw, Upload } from 'lucide-react';
import StepShell, { StepError } from './StepShell';
import Webcam from 'react-webcam';
import { uploadFaceImage } from '../../../api/verification';
import { compressImage } from '../../../lib/compressImage';

// Why the camera could not start, in words a person can act on.
const cameraProblem = (err) => {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera access was blocked. Allow the camera for this site, or take a selfie with your phone camera below.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found. Take a selfie with your phone camera below.';
  if (name === 'NotReadableError') return 'The camera is being used by another app. Close it and retry, or take a selfie below.';
  if (typeof navigator !== 'undefined' && !navigator.mediaDevices?.getUserMedia) return 'This browser cannot open the camera (apps like WhatsApp and Instagram block it). Take a selfie below, or open the site in Safari or Chrome.';
  return 'The camera could not start. Take a selfie with your phone camera below.';
};

export default function WebcamCaptureStep({ onBack, onContinue }) {
  const webcamRef = useRef(null);
  const fileRef = useRef(null);
  const [imgSrc, setImgSrc] = useState(null);
  const [pickedFile, setPickedFile] = useState(null); // selfie taken with the phone's own camera
  const [facingMode, setFacingMode] = useState('user');
  const [isCaptured, setIsCaptured] = useState(false);
  const [camReady, setCamReady] = useState(false);
  const [camError, setCamError] = useState(
    typeof navigator !== 'undefined' && !navigator.mediaDevices?.getUserMedia ? cameraProblem(null) : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (!imageSrc) {
      setError('The camera is not ready yet. Wait a moment and try again.');
      return;
    }
    setError('');
    setPickedFile(null);
    setImgSrc(imageSrc);
    setIsCaptured(true);
  }, [webcamRef]);

  // Fallback: the phone's own camera app (or a photo) through a file picker.
  const onPickSelfie = async (e) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setError('');
    const file = await compressImage(picked, { max: 1280 });
    setPickedFile(file);
    setImgSrc(URL.createObjectURL(file));
    setIsCaptured(true);
  };

  const retake = () => {
    setImgSrc(null);
    setPickedFile(null);
    setIsCaptured(false);
    setError('');
    setCamReady(false);
  };

  const switchCamera = () => {
    setCamReady(false);
    setCamError('');
    setFacingMode(prev => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleUpload = async () => {
    if (!imgSrc) return;

    setLoading(true);
    setError('');

    try {
      // Use the picked selfie as is, or turn the webcam snapshot (data URL) into a file.
      const file = pickedFile || new File([await fetch(imgSrc).then(res => res.blob())], 'face-image.jpg', { type: 'image/jpeg' });

      const formData = new FormData();
      formData.append('image', file);
  
      const response = await uploadFaceImage(formData);
      console.log('Upload response:', response); // Debug log
  
      if (response && response.success) {
        // Ensure we're passing the string filename, not the response object
        onContinue(response.data.faceImage);
      } else {
        throw new Error(response?.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.message || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // `ideal`, not exact: phones that can't give 1280x720 still start the camera.
  const videoConstraints = {
    facingMode,
    width: { ideal: 1280 },
    height: { ideal: 720 },
  };

  const tips = [
    'Find a well-lit spot with no strong shadows.',
    'Keep your whole face inside the frame and look straight at the camera.',
    'Remove sunglasses, hats or anything covering your face.',
    'Your photo is kept private and used only to verify your identity.'
  ];

  return (
    <StepShell
      title="Take a selfie"
      subtitle="We compare it with your ID to confirm it’s really you."
      tips={tips}
      actions={<>
        {onBack && (
          <button type="button" onClick={onBack} disabled={loading} className="kyc-btn kyc-btn-ghost">Back</button>
        )}
        {isCaptured ? (
          <button type="button" onClick={handleUpload} disabled={loading} className="kyc-btn">
            {loading ? 'Uploading…' : 'Use this photo'}
          </button>
        ) : camError ? (
          <button type="button" onClick={() => fileRef.current?.click()} className="kyc-btn"><Camera className="w-4 h-4" />Take a selfie</button>
        ) : (
          <button type="button" onClick={capture} disabled={!camReady} className="kyc-btn"><Camera className="w-4 h-4" />{camReady ? 'Capture photo' : 'Starting camera…'}</button>
        )}
      </>}
    >
      <input ref={fileRef} type="file" accept="image/*" capture="user" className="hidden" onChange={onPickSelfie} />

      <div className="relative w-full max-w-[320px] mx-auto aspect-square rounded-[20px] overflow-hidden bg-black border border-white/10">
        {!isCaptured ? (
          camError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera className="w-8 h-8 text-neutral-500" />
              <p className="text-[12px] leading-5 text-neutral-300">{camError}</p>
            </div>
          ) : (
            <>
              <Webcam
                key={facingMode}
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                screenshotQuality={0.9}
                mirrored={facingMode === 'user'}
                videoConstraints={videoConstraints}
                onUserMedia={() => { setCamReady(true); setCamError(''); }}
                onUserMediaError={(err) => { setCamReady(false); setCamError(cameraProblem(err)); }}
                className="w-full h-full object-cover"
              />
              {!camReady && <div className="absolute inset-0 flex items-center justify-center text-[12px] text-neutral-400">Starting camera…</div>}
              <div className="absolute inset-[12%] border-2 border-white/70 rounded-[999px] pointer-events-none" />
            </>
          )
        ) : (
          <img src={imgSrc} alt="Your selfie" className="w-full h-full object-cover" />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px]">
        {isCaptured ? (
          <button type="button" onClick={retake} disabled={loading} className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-zinc-100"><RotateCw className="w-3.5 h-3.5" />Retake</button>
        ) : (
          <>
            {!camError && <button type="button" onClick={switchCamera} className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-zinc-100"><RotateCw className="w-3.5 h-3.5" />Switch camera</button>}
            {!camError && <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-zinc-100"><Upload className="w-3.5 h-3.5" />Use your phone’s camera instead</button>}
          </>
        )}
      </div>

      <StepError>{error}</StepError>
    </StepShell>
  );
}
