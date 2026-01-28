'use client'

import { useState, useEffect, useRef } from 'react'
import { Camera, Keyboard, X } from 'lucide-react'
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library'

interface BarcodeScannerProps {
  onScan: (barcode: string) => void
  onClose: () => void
}

export default function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [inputMode, setInputMode] = useState<'camera' | 'manual'>('manual')
  const [manualBarcode, setManualBarcode] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null)

  useEffect(() => {
    if (inputMode === 'camera') {
      startCamera()
    } else {
      stopCamera()
    }

    return () => {
      stopCamera()
    }
  }, [inputMode])

  const startCamera = async () => {
    try {
      setIsScanning(true)
      setError(null)

      // Initialize the code reader
      codeReaderRef.current = new BrowserMultiFormatReader()

      // Get available video devices
      const videoInputDevices = await codeReaderRef.current.listVideoInputDevices()

      if (videoInputDevices.length === 0) {
        throw new Error('No camera found')
      }

      // Try to use back camera if available (for mobile)
      const selectedDeviceId = videoInputDevices.length > 1
        ? videoInputDevices[videoInputDevices.length - 1].deviceId
        : videoInputDevices[0].deviceId

      // Start decoding from video element
      await codeReaderRef.current.decodeFromVideoDevice(
        selectedDeviceId,
        videoRef.current!,
        (result, error) => {
          if (result) {
            const barcode = result.getText()
            console.log('Barcode detected:', barcode)
            onScan(barcode)
            stopCamera()
            onClose()
          }
          // Ignore NotFoundException as it just means no barcode was found in this frame
          if (error && !(error instanceof NotFoundException)) {
            console.error('Barcode scanning error:', error)
          }
        }
      )
    } catch (err) {
      console.error('Error accessing camera:', err)
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(`Could not access camera: ${errorMessage}`)
      setInputMode('manual')
      setIsScanning(false)
    }
  }

  const stopCamera = () => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset()
      codeReaderRef.current = null
    }
    setIsScanning(false)
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (manualBarcode.trim()) {
      onScan(manualBarcode.trim())
      setManualBarcode('')
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Scan Barcode</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-4">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setInputMode('manual')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg ${
                inputMode === 'manual'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              <Keyboard size={20} />
              Manual Entry
            </button>
            <button
              onClick={() => setInputMode('camera')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg ${
                inputMode === 'camera'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              <Camera size={20} />
              Camera Scan
            </button>
          </div>

          {inputMode === 'manual' ? (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter Barcode Number
                </label>
                <input
                  type="text"
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  placeholder="Scan or type barcode"
                  autoFocus
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-lg"
                />
                <p className="mt-2 text-sm text-gray-500">
                  You can use a handheld barcode scanner device to scan directly into this field
                </p>
              </div>
              <button
                type="submit"
                disabled={!manualBarcode.trim()}
                className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400 font-medium"
              >
                Search Product
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="relative bg-black rounded-lg overflow-hidden" style={{ height: '300px' }}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {isScanning && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="border-4 border-green-500 w-64 h-32 rounded-lg animate-pulse"></div>
                  </div>
                )}
              </div>

              {error ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-800">
                    <strong>Error:</strong> {error}
                  </p>
                  <p className="text-sm text-red-700 mt-1">
                    Please use Manual Entry mode or check your camera permissions.
                  </p>
                </div>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    <strong>Tip:</strong> Point your camera at a barcode. It will be detected automatically.
                    Supported formats: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, and more.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
