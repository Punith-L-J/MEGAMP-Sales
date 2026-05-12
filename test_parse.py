import pandas as pd
import numpy as np
import datetime

def clean_num(x):
    if pd.isna(x) or x == "-" or str(x).strip() == "":
        return 0.0
    try:
        val = str(x).replace(',', '').replace(' ', '').strip()
        if not val: return 0.0
        return float(val)
    except:
        return 0.0

df_raw = pd.read_excel('Book1.xlsx', sheet_name='Sheet2', header=None)

kam_summaries = {}
target_kams = ['Ravindra - North KA', 'Rudregowda - South KA', 'Uvaraj - TN', 'Thanga TN', 'Mani TN']

for i in range(len(df_raw)):
    val0 = str(df_raw.iloc[i, 0]).strip()
    if any(tk in val0 for tk in target_kams):
        kam_name = next(tk for tk in target_kams if tk in val0)
        if kam_name not in kam_summaries:
            kam_summaries[kam_name] = {
                'collected': clean_num(df_raw.iloc[i, 1]),
                'target_val': clean_num(df_raw.iloc[i, 2]),
                'target_qty': clean_num(df_raw.iloc[i, 3]),
                'achieved_val': clean_num(df_raw.iloc[i, 4]),
                'customers': []
            }
    if len(kam_summaries) == 5:
        break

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
            'achieved_val': clean_num(row[4])
        })

data = []
for kam, info in kam_summaries.items():
    for cust in info['customers']:
        data.append({
            'KAM': kam,
            'Customer': cust['name'],
            'Target': cust['target_val'],
            'Achieved': cust['achieved_val'],
            'Collected': cust['collected']
        })

df = pd.DataFrame(data)
print(f"Total Target in Customers: {df['Target'].sum()}")
print(f"Total Achieved in Customers: {df['Achieved'].sum()}")
print(f"Total Collected in Customers: {df['Collected'].sum()}")

print("KAM Summary from Excel Rows 1-6:")
tot_t = 0
tot_a = 0
tot_c = 0
for kam, info in kam_summaries.items():
    tot_t += info['target_val']
    tot_a += info['achieved_val']
    tot_c += info['collected']
    print(f"{kam}: Target={info['target_val']}, Ach={info['achieved_val']}, Coll={info['collected']}")
print(f"Total Excel Target: {tot_t}")
print(f"Total Excel Achieved: {tot_a}")
print(f"Total Excel Collected: {tot_c}")

