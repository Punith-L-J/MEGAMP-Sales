import pandas as pd
import numpy as np
import datetime
import os

def create_exact_dummy_data():
    input_file = 'Book1.xlsx'
    output_file = 'dummy_sales_data.xlsx'
    
    if os.path.exists(output_file):
        os.remove(output_file)

    try:
        df_raw = pd.read_excel(input_file, sheet_name='Sheet2', header=None)
    except Exception as e:
        print(f"Error reading {input_file}: {e}")
        return

    def clean_num(x):
        if pd.isna(x) or x == "-" or str(x).strip() == "":
            return 0.0
        try:
            val = str(x).replace(',', '').replace(' ', '').strip()
            if not val: return 0.0
            return float(val)
        except:
            return 0.0

    # 1. Identify KAMs and their Summary Totals (Rows 1-6)
    kam_summaries = {}
    target_kams = ['Ravindra - North KA', 'Rudregowda - South KA', 'Thanga TN', 'Mani TN']
    
    for i in range(len(df_raw)):
        val0 = str(df_raw.iloc[i, 0]).strip()
        if any(tk in val0 for tk in target_kams):
            kam_name = next(tk for tk in target_kams if tk in val0)
            if kam_name not in kam_summaries:
                kam_summaries[kam_name] = {
                    'collected': clean_num(df_raw.iloc[i, 1]),
                    'target_val': clean_num(df_raw.iloc[i, 2]),
                    'target_qty': clean_num(df_raw.iloc[i, 3]),
                    'achieved_qty': clean_num(df_raw.iloc[i, 4]),
                    'customers': []
                }
        if len(kam_summaries) == 4:
            break

    print(f"Found KAM summaries for: {list(kam_summaries.keys())}")

    # 2. Extract Customer Rows
    current_kam = None
    for i in range(7, len(df_raw)):
        row = df_raw.iloc[i]
        val0 = str(row[0]).strip() if pd.notna(row[0]) else ""
        
        found_kam = None
        for k in kam_summaries.keys():
            if k == val0:
                found_kam = k
                break
        
        if found_kam:
            current_kam = found_kam
            continue
            
        if not val0 or val0 in ["KAM", "Total", "nan"] or "Sales" in val0 or str(row[1]).strip() == "Total Collected":
            continue
            
        if current_kam:
            kam_summaries[current_kam]['customers'].append({
                'name': val0,
                'collected': clean_num(row[1]),
                'target_val': clean_num(row[2]),
                'target_qty': clean_num(row[3]),
                'achieved_qty': clean_num(row[4])
            })

    # 3. Generate exactly matching records
    data = []
    fixed_date = datetime.date(2026, 5, 1)

    for kam, info in kam_summaries.items():
        total_cust_collected = sum(c['collected'] for c in info['customers'])
        total_cust_target_val = sum(c['target_val'] for c in info['customers'])
        total_cust_target_qty = sum(c['target_qty'] for c in info['customers'])
        total_cust_achieved_qty = sum(c['achieved_qty'] for c in info['customers'])
        
        # Add adjustment rows if there are differences so the KAM sum perfectly matches
        diff_collected = info['collected'] - total_cust_collected
        diff_target_val = info['target_val'] - total_cust_target_val
        diff_target_qty = info['target_qty'] - total_cust_target_qty
        diff_achieved_qty = info['achieved_qty'] - total_cust_achieved_qty

        if round(diff_collected, 2) != 0 or round(diff_target_val, 2) != 0 or round(diff_target_qty, 2) != 0 or round(diff_achieved_qty, 2) != 0:
            info['customers'].append({
                'name': f'Adjustment / Unmapped ({kam})',
                'collected': diff_collected,
                'target_val': diff_target_val,
                'target_qty': diff_target_qty,
                'achieved_qty': diff_achieved_qty
            })

        for cust in info['customers']:
            # Derive achieved_val proportionally from target_val and target_qty
            calc_achieved_val = 0
            if cust['target_qty'] > 0 and cust['target_val'] > 0:
                calc_achieved_val = round((cust['achieved_qty'] / cust['target_qty']) * cust['target_val'], 2)
            elif cust['target_val'] > 0 and cust['achieved_qty'] > 0:
                # If there's achieved_qty but no target_qty, we just use target_val as a fallback ratio of 1
                calc_achieved_val = cust['target_val']

            data.append({
                'Date': fixed_date.strftime('%Y-%m-%d'),
                'KAM': kam,
                'Customer': cust['name'],
                'Customer Segment': 'Platinum',
                'Sales Value': cust['target_val'], 
                'Gross Profit': 0,
                'Batteries': cust['achieved_qty'],
                'Target Amount': cust['target_val'],
                'Achieved Amount': calc_achieved_val,
                'Quantity Target': cust['target_qty'],
                'Dealer Name': cust['name'],
                'Billed Amount': cust['target_val'],
                'Payment Received': cust['collected'],
                'Outstanding Amount': cust['target_val'] - cust['collected'] if cust['target_val'] > 0 else 0,
                'Aging Days': 0,
                'Expenses': 0,
                'Expense Category': 'Office',
                'Unolo Visits': 0,
                'Unolo Productive': 0,
                'Unolo KMs': 0
            })

    df_final = pd.DataFrame(data)
    
    # Zero out Gross Profit so we don't introduce fake values
    df_final['Gross Profit'] = 0

    df_final.to_excel(output_file, index=False)
    
    print(f"Generated {len(df_final)} rows.")
    print(f"Final Total Collected: {df_final['Payment Received'].sum():,.2f} (Expected: {sum(info['collected'] for info in kam_summaries.values()):,.2f})")
    print(f"Final Total Target: {df_final['Target Amount'].sum():,.2f} (Expected: {sum(info['target_val'] for info in kam_summaries.values()):,.2f})")

if __name__ == '__main__':
    create_exact_dummy_data()
