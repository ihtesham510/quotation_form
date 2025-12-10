import type { SelfContainedQuoteData } from './types'
import { Step1CustomerInfo } from './step1'
import { Step2ProductSelection } from './step2'
import { Step3AddonsServices } from './step3'
import { Step4PricingDiscounts } from './step4'
import { Step5QuotePreview } from './step5'
import { useCurtainQuoteContext } from './context'
import Stepper, { Step } from '../ui/stepper'
import { useRouter } from '@tanstack/react-router'

interface BlindQuotationFormProps {
	onSaveQuote: (data: SelfContainedQuoteData) => void
	onGeneratePDF: (data: SelfContainedQuoteData) => Promise<void>
	onEmail: (data: SelfContainedQuoteData) => void
}

export function BlindQuotationForm({ onSaveQuote, onGeneratePDF, onEmail }: BlindQuotationFormProps) {
	const { setCurrentStep, currentStep, validateStep } = useCurtainQuoteContext()
	const router = useRouter()
	const steps = ['Customer Info', 'Product Selection', 'Add-ons & Services', 'Pricing & Discounts', 'Quote Preview']
	return (
		<Stepper
			stepperTitle={steps[currentStep - 1]}
			onFinalStepCompleted={() => router.navigate({ to: '/dashboard/curtains_quotation/history' })}
			initialStep={currentStep}
			onStepChange={setCurrentStep}
			validateStep={validateStep}
		>
			<Step>
				<Step1CustomerInfo />
			</Step>
			<Step>
				<Step2ProductSelection />
			</Step>
			<Step>
				<Step3AddonsServices />
			</Step>
			<Step>
				<Step4PricingDiscounts />
			</Step>
			<Step>
				<Step5QuotePreview onSaveQuote={onSaveQuote} onGeneratePDF={onGeneratePDF} onEmail={onEmail} />
			</Step>
		</Stepper>
	)
}
