import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ArrowLeft, ArrowRight, Home, Package, Plus, DollarSign, Eye } from 'lucide-react'
import type { SelfContainedQuoteData } from './types'
import { Step1CustomerInfo } from './step1'
import { Step2ProductSelection } from './step2'
import { Step3AddonsServices } from './step3'
import { Step4PricingDiscounts } from './step4'
import { Step5QuotePreview } from './step5'
import { useCurtainQuoteContext } from './context'

interface BlindQuotationFormProps {
	onSaveQuote: (data: SelfContainedQuoteData) => void
	onGeneratePDF: (data: SelfContainedQuoteData) => Promise<void>
	onEmail: (data: SelfContainedQuoteData) => void
}

export function BlindQuotationForm({ onSaveQuote, onGeneratePDF, onEmail }: BlindQuotationFormProps) {
	const { setCurrentStep, currentStep, validateStep } = useCurtainQuoteContext()
	const steps = [
		{ number: 1, title: 'Customer Info', icon: Home },
		{ number: 2, title: 'Product Selection', icon: Package },
		{ number: 3, title: 'Add-ons & Services', icon: Plus },
		{ number: 4, title: 'Pricing & Discounts', icon: DollarSign },
		{ number: 5, title: 'Quote Preview', icon: Eye },
	]
	const nextStep = () => {
		if (validateStep(currentStep)) {
			setCurrentStep(prev => Math.min(prev + 1, 5))
		}
	}

	const prevStep = () => {
		setCurrentStep(prev => Math.max(prev - 1, 1))
	}

	const goToStep = (step: number) => {
		if (step <= currentStep || validateStep(currentStep)) {
			setCurrentStep(step)
		}
	}

	const renderStepContent = () => {
		switch (currentStep) {
			case 1:
				return <Step1CustomerInfo />
			case 2:
				return <Step2ProductSelection />
			case 3:
				return <Step3AddonsServices />
			case 4:
				return <Step4PricingDiscounts />
			case 5:
				return <Step5QuotePreview onSaveQuote={onSaveQuote} onGeneratePDF={onGeneratePDF} onEmail={onEmail} />
			default:
				return null
		}
	}

	return (
		<div className='min-h-screen bg-background'>
			<div className='container mx-auto py-8'>
				<div className='mx-auto'>
					{/* Progress Indicator */}
					<div className='mb-8'>
						<div className='flex items-center justify-between mb-4'>
							{steps.map((step, index) => {
								const Icon = step.icon
								const isActive = currentStep === step.number
								const isCompleted = currentStep > step.number

								return (
									<div key={step.number} className='flex items-center'>
										<button
											onClick={() => goToStep(step.number)}
											className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors ${
												isActive
													? 'border-primary bg-primary text-primary-foreground'
													: isCompleted
														? 'border-green-500 bg-green-500 text-white'
														: 'border-muted-foreground bg-background text-muted-foreground hover:border-primary'
											}`}
										>
											<Icon className='w-4 h-4' />
										</button>
										<div className='ml-2 hidden sm:block'>
											<div
												className={`text-sm font-medium ${isActive ? 'text-primary' : isCompleted ? 'text-green-600' : 'text-muted-foreground'}`}
											>
												{step.title}
											</div>
										</div>
										{index < steps.length - 1 && (
											<div className={`flex-1 h-0.5 mx-4 ${isCompleted ? 'bg-green-500' : 'bg-muted'}`} />
										)}
									</div>
								)
							})}
						</div>
						<Progress value={(currentStep / 5) * 100} className='w-full' />
					</div>

					{/* Step Content */}
					<Card className='mb-8'>
						<CardContent className='p-6'>{renderStepContent()}</CardContent>
					</Card>

					{/* Navigation */}
					<div className='flex justify-between'>
						<Button
							onClick={prevStep}
							disabled={currentStep === 1}
							variant='outline'
							className='flex items-center gap-2 bg-transparent'
						>
							<ArrowLeft className='w-4 h-4' />
							Previous
						</Button>

						{currentStep < 5 && (
							<Button onClick={nextStep} className='flex items-center gap-2'>
								Next
								<ArrowRight className='w-4 h-4' />
							</Button>
						)}
					</div>
				</div>
			</div>
		</div>
	)
}
