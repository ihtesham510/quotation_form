export type MeasurementUnit = 'm' | 'cm' | 'mm'

const roundToPrecision = (value: number, decimals: number = 6): number => {
	return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals)
}

export const convertToMeters = (value: number, unit: MeasurementUnit): number => {
	if (unit === 'cm') return roundToPrecision(value / 100)
	if (unit === 'mm') return roundToPrecision(value / 1000)
	return value
}

export const convertFromMeters = (valueInMeters: number, unit: MeasurementUnit): number => {
	if (unit === 'cm') return roundToPrecision(valueInMeters * 100)
	if (unit === 'mm') return roundToPrecision(valueInMeters * 1000)
	return valueInMeters
}
